<?php

declare(strict_types=1);

use App\Models\Click;
use App\Models\Job;
use App\Models\Project;
use App\Models\Technology;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia;

it('renders the homepage', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('welcome'));
});

it('renders the about page with the jobs, newest first, including their projects and technologies', function () {
    $older = Job::factory()->create(['started_at' => now()->subYears(3)]);
    $newer = Job::factory()->create(['started_at' => now()->subYear()]);
    $project = Project::factory()->for($newer)->create();
    $project->technologies()->attach(Technology::factory()->create(['name' => 'Laravel']));

    $this->get(route('about'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('about')
            ->has('jobs', 2)
            ->where('jobs.0.id', $newer->id)
            ->where('jobs.1.id', $older->id)
            ->where('jobs.0.projects.0.slug', $project->slug)
            ->where('jobs.0.projects.0.technologies.0.name', 'Laravel')
            ->has('jobs.1.projects', 0)
        );
});

it('renders the projects page with technologies and nested projects', function () {
    $job = Job::factory()->create();
    $project = Project::factory()->for($job)->create();
    $technology = Technology::factory()->create(['name' => 'Laravel']);
    $project->technologies()->attach($technology);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('projects')
            ->has('technologies', 1)
            ->where('technologies.0.name', 'Laravel')
            ->has('allJobs', 1)
            ->has('allJobs.0.projects', 1)
            ->where('allJobs.0.projects.0.id', $project->id)
            ->has('allJobs.0.projects.0.technologies', 1)
        );
});

it('renders a project page by its slug', function () {
    $project = Project::factory()->for(Job::factory())->create(['title' => 'Worcester Bosch', 'description' => str_repeat('word ', 60)]);

    $this->get('/projects/worcester-bosch')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->component('project')
            ->where('project.id', $project->id)
            ->where('isIndexable', true)
        );
});

it('marks a project page with a thin description as not indexable', function () {
    Project::factory()->for(Job::factory())->create(['title' => 'Kobra PDF', 'description' => 'PDF service']);

    $this->get('/projects/kobra-pdf')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->where('isIndexable', false));
});

it('marks a project page hidden from the CV as not indexable, even with a long description', function () {
    Project::factory()->for(Job::factory())->hiddenFromCv()->create(['title' => 'SEO Tools', 'description' => str_repeat('word ', 60)]);

    $this->get('/projects/seo-tools')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->where('isIndexable', false));
});

it('links a project page to the newer and older projects, in projects page order', function () {
    $job = Job::factory()->create();
    $oldest = Project::factory()->for($job)->create(['published_at' => '2020-01-01']);
    $middle = Project::factory()->for($job)->create(['published_at' => '2022-01-01']);
    $sameDayNewer = Project::factory()->for($job)->create(['published_at' => '2022-01-01']);
    $newest = Project::factory()->for($job)->create(['published_at' => '2024-01-01']);

    $this->get(route('projects.show', $middle))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('previousProject.slug', $sameDayNewer->slug)
            ->where('nextProject.slug', $oldest->slug)
        );

    $this->get(route('projects.show', $newest))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('previousProject', null)
            ->where('nextProject.slug', $sameDayNewer->slug)
        );

    $this->get(route('projects.show', $oldest))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('previousProject.slug', $middle->slug)
            ->where('nextProject', null)
        );
});

it('returns 404 for an unknown project slug', function () {
    $this->get('/projects/does-not-exist')->assertNotFound();
});

it('renders the freelance page', function () {
    $this->get('/freelance-laravel-developer-london')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('freelance'));
});

it('renders the contact page', function () {
    $this->get(route('contact'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('contact'));
});

it('renders the privacy policy page', function () {
    $this->get('/privacy-policy')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('privacy-policy'));
});

it('renders the cookie policy page', function () {
    $this->get('/cookie-policy')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('cookie-policy'));
});

it('permanently redirects the legacy cv.pdf path to the cv route', function () {
    $this->get('/cv.pdf')->assertMovedPermanently()->assertRedirect('/cv');
});

it('redirects the login route to the admin panel', function () {
    $this->get(route('login'))->assertRedirect('admin/login');
});

it('records a click and serves the cv pdf', function () {
    Queue::fake();
    Job::factory()->has(Project::factory()->count(2))->create();

    $response = $this->get(route('cv'));

    $response->assertOk();
    $response->assertHeader('Content-Type', 'application/pdf');

    expect($response->getContent())->toStartWith('%PDF-')
        ->and(Click::count())->toBe(1);
});

it('throttles repeated cv requests from the same address', function () {
    expect(Route::getRoutes()->getByName('cv')->gatherMiddleware())->toContain('throttle:pdf');

    Route::get('pdf-throttle-probe', fn () => 'ok')->middleware('throttle:pdf');

    foreach (range(1, 20) as $ignored) {
        $this->get('pdf-throttle-probe')->assertOk();
    }

    $this->get('pdf-throttle-probe')->assertStatus(429);
});

it('renders the homepage body class server-side so the first paint does not shift', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertSee('<body class="homepage">', false);
});
