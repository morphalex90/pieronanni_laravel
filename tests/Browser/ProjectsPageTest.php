<?php

declare(strict_types=1);

use App\Models\Job;
use App\Models\Project;
use App\Models\Technology;
use Illuminate\Support\Facades\Vite;

beforeEach(function (): void {
    // Load the built bundle and render client-side, as in AccessibilityTest: the filters run in the browser.
    $this->withVite();
    Vite::useHotFile(storage_path('framework/testing/vite.hot'));
    config(['inertia.ssr.enabled' => false]);

    Technology::factory()->create(['key' => '*', 'name' => 'All']);
});

it('filters projects by technology and grouping and keeps both in the URL', function (): void {
    $laravel = Technology::factory()->create(['key' => 'laravel', 'name' => 'Laravel']);
    $wordpress = Technology::factory()->create(['key' => 'wordpress', 'name' => 'WordPress']);
    Technology::factory()->create(['key' => 'magento', 'name' => 'Magento']);

    $job = Job::factory()->create();
    Project::factory()->for($job)->hasAttached($laravel)->create(['title' => 'Laravel Platform']);
    Project::factory()->for($job)->hasAttached($wordpress)->create(['title' => 'Brochure Site']);

    $page = visit('/projects');

    // Magento has no projects, so it gets no filter button: All, Laravel and WordPress remain.
    $page->assertCount('.technologies__single', 3)
        ->click('.technologies__single:has-text("Laravel")')
        ->assertQueryStringHas('tech', 'laravel')
        ->assertSee('Laravel Platform')
        ->assertDontSee('Brochure Site')
        ->select('.projects-toolbar__sort select', 'year')
        ->assertQueryStringHas('group', 'year')
        ->assertQueryStringHas('tech', 'laravel')
        ->assertNoJavaScriptErrors();
});

it('sends Plausible events when filtering and regrouping projects', function (): void {
    $laravel = Technology::factory()->create(['key' => 'laravel', 'name' => 'Laravel']);
    Project::factory()->for(Job::factory())->hasAttached($laravel)->create();

    $page = visit('/projects');

    // Plausible is only loaded in production, so stand in for it and record what the page sends.
    $page->script('window.trackedEvents = []; window.plausible = (name, options) => window.trackedEvents.push([name, options?.props ?? null]); null');

    $page->click('.technologies__single:has-text("Laravel")')
        ->select('.projects-toolbar__sort select', 'year')
        ->assertQueryStringHas('group', 'year');

    expect($page->script('window.trackedEvents'))->toBe([
        ['Project Filter', ['tech' => 'laravel']],
        ['Project Group Change', ['group' => 'year']],
    ]);
});

it('restores the technology filter and year grouping from the URL', function (): void {
    $laravel = Technology::factory()->create(['key' => 'laravel', 'name' => 'Laravel']);
    $wordpress = Technology::factory()->create(['key' => 'wordpress', 'name' => 'WordPress']);

    $job = Job::factory()->create();
    Project::factory()->for($job)->hasAttached($laravel)->create(['title' => 'Newer App', 'published_at' => '2025-03-01']);
    Project::factory()->for($job)->hasAttached($laravel)->create(['title' => 'Older App', 'published_at' => '2021-06-01']);
    Project::factory()->for($job)->hasAttached($wordpress)->create(['title' => 'Brochure Site', 'published_at' => '2025-05-01']);

    visit('/projects?tech=laravel&group=year')
        ->assertValue('.projects-toolbar__sort select', 'year')
        ->assertSee('2025 (1)')
        ->assertSee('2021 (1)')
        ->assertDontSee('Brochure Site')
        ->assertNoJavaScriptErrors();
});

it('collapses a company group with more than eight projects until "Show all" is pressed', function (): void {
    $job = Job::factory()->create();
    Project::factory()->count(9)->for($job)->create();

    visit('/projects')
        ->assertCount('.project-card', 8)
        ->assertSee('Show all 9 projects')
        ->click('.projects-section__toggle')
        ->assertCount('.project-card', 9)
        ->assertSee('Show fewer')
        ->assertNoJavaScriptErrors();
});
