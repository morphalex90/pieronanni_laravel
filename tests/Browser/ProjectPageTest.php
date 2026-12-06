<?php

declare(strict_types=1);

use App\Models\Job;
use App\Models\Project;
use Illuminate\Support\Facades\Vite;

beforeEach(function (): void {
    // Load the built bundle and render client-side, as in AccessibilityTest: the slider runs in the browser.
    $this->withVite();
    Vite::useHotFile(storage_path('framework/testing/vite.hot'));
    config(['inertia.ssr.enabled' => false]);
});

it('shows multiple screenshots in a slider that moves between them', function (): void {
    $project = Project::factory()->for(Job::factory())->create(['title' => 'Slider Project']);
    attachScreenshots($project, 3);

    visit('/projects/' . $project->slug)
        ->assertCount('.image-slider__slide', 3)
        ->assertAttribute('.image-slider__slide:nth-child(1)', 'aria-hidden', 'false')
        ->assertSeeIn('.image-slider__status', 'Screenshot 1 of 3')
        ->click('.image-slider__arrow--next')
        ->assertAttribute('.image-slider__slide:nth-child(2)', 'aria-hidden', 'false')
        ->assertSeeIn('.image-slider__status', 'Screenshot 2 of 3')
        ->assertAttribute('.image-slider__slide:nth-child(1)', 'aria-hidden', 'true')
        ->click('.image-slider__arrow--prev')
        ->click('.image-slider__arrow--prev')
        ->assertAttribute('.image-slider__slide:nth-child(3)', 'aria-hidden', 'false')
        ->assertNoJavaScriptErrors();
});

it('shows a single screenshot without slider arrows', function (): void {
    $project = Project::factory()->for(Job::factory())->create(['title' => 'Single Image Project']);
    attachScreenshots($project, 1);

    visit('/projects/' . $project->slug)
        ->assertCount('.image-slider__slide', 1)
        ->assertMissing('.image-slider__arrow')
        ->assertMissing('.image-slider__status')
        ->assertNoJavaScriptErrors();
});
