<?php

declare(strict_types=1);

use App\Actions\RenderCv;
use App\Models\Job;
use App\Models\Project;

it('lists freelance projects under selected projects instead of the experience timeline', function (): void {
    $freelanceJob = Job::factory()->create([
        'title' => 'Freelance Web Developer',
        'company' => ['name' => 'Piero Nanni', 'url' => 'https://pieronanni.me'],
    ]);
    Project::factory()->for($freelanceJob)->create(['title' => 'OctoURL']);
    Project::factory()->for(Job::factory()->create(['title' => 'Backend Developer']))->create(['title' => 'Worcester Bosch']);

    $html = app(RenderCv::class)->html();

    expect($html)->not->toContain('Freelance Web Developer')
        ->and(mb_strpos($html, 'Worcester Bosch'))->toBeLessThan(mb_strpos($html, 'Selected Projects'))
        ->and(mb_strpos($html, 'OctoURL'))->toBeGreaterThan(mb_strpos($html, 'Selected Projects'));
});

it('shows the year each selected project was published', function (): void {
    $freelanceJob = Job::factory()->create(['company' => ['name' => 'Piero Nanni', 'url' => 'https://pieronanni.me']]);
    Project::factory()->for($freelanceJob)->create(['title' => 'ApexMidnight', 'published_at' => '2026-07-09']);

    $html = app(RenderCv::class)->html();

    expect($html)->toMatch('/ApexMidnight<\/a>\s*<span[^>]*>\s*·\s*2026\s*<\/span>/');
});

it('tags selected project links with cv utm parameters, keeping existing queries and skipping archive snapshots', function (): void {
    $freelanceJob = Job::factory()->create(['company' => ['name' => 'Piero Nanni', 'url' => 'https://pieronanni.me']]);
    Project::factory()->for($freelanceJob)->create(['title' => 'OctoURL', 'url' => 'https://octourl.com/?ref=home']);
    Project::factory()->for($freelanceJob)->create(['title' => 'La Buona Bottega', 'url' => 'https://web.archive.org/web/20230601131559/https://www.labuonabottega.it/']);
    Project::factory()->for(Job::factory())->create(['title' => 'Worcester Bosch', 'url' => 'https://www.worcester-bosch.co.uk']);

    $html = app(RenderCv::class)->html();

    expect($html)->toContain('href="https://octourl.com/?ref=home&amp;utm_source=cv&amp;utm_medium=pdf&amp;utm_campaign=selected_projects"')
        ->toContain('href="https://web.archive.org/web/20230601131559/https://www.labuonabottega.it/"')
        ->toContain('href="https://www.worcester-bosch.co.uk"');
});

it('leaves out projects hidden from the cv', function (): void {
    $freelanceJob = Job::factory()->create(['company' => ['name' => 'Piero Nanni', 'url' => 'https://pieronanni.me']]);
    Project::factory()->for($freelanceJob)->create(['title' => 'OctoURL']);
    Project::factory()->for($freelanceJob)->hiddenFromCv()->create(['title' => 'KrakaTech']);
    Project::factory()->for(Job::factory())->hiddenFromCv()->create(['title' => 'Centro Carrelli']);

    $html = app(RenderCv::class)->html();

    expect($html)->toContain('OctoURL')
        ->not->toContain('KrakaTech')
        ->not->toContain('Centro Carrelli');
});

it('omits the selected projects section when there is no freelance job', function (): void {
    Project::factory()->for(Job::factory()->create(['title' => 'Backend Developer']))->create(['title' => 'Worcester Bosch']);

    $html = app(RenderCv::class)->html();

    expect($html)->toContain('Backend Developer')
        ->not->toContain('Selected Projects');
});
