<?php

declare(strict_types=1);

use App\Models\Job;
use App\Models\Project;
use App\Models\Technology;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Vite;
use Pest\Browser\Api\PendingAwaitablePage;

/**
 * The JSON-LD is rendered by React in the page head, so it is read from the browser rather than the server response.
 * Inertia fills the head after the page renders, so this waits until Meta's output (JSON-LD, or the robots tag on
 * noindex pages) is there.
 *
 * @return Collection<int, array<string, mixed>>|null
 */
function structuredDataGraph(PendingAwaitablePage $page): ?Collection
{
    $structuredData = $page->script(<<<'JS'
        async () => {
            const isHeadRendered = () => document.querySelector('script[type="application/ld+json"], meta[name="robots"]') !== null;

            for (const deadline = Date.now() + 5000; !isHeadRendered() && Date.now() < deadline; ) {
                await new Promise((resolve) => setTimeout(resolve, 50));
            }

            const script = document.querySelector('script[type="application/ld+json"]');

            return script ? JSON.parse(script.textContent) : null;
        }
    JS);

    return $structuredData === null ? null : collect($structuredData['@graph']);
}

/**
 * @param  Collection<int, array<string, mixed>>  $graph
 * @return array<string, mixed>|null
 */
function graphNode(Collection $graph, string $type): ?array
{
    return $graph->firstWhere('@type', $type);
}

beforeEach(function (): void {
    // Load the built bundle and render client-side, as in AccessibilityTest.
    $this->withVite();
    Vite::useHotFile(storage_path('framework/testing/vite.hot'));
    config(['inertia.ssr.enabled' => false]);
});

it('lists current employers as worksFor and past employers as alumniOf, leaving out freelance work', function (): void {
    Job::factory()->create([
        'title' => 'Backend Developer ',
        'company' => ['name' => 'Current Co', 'url' => 'https://current.example'],
        'started_at' => '2024-01-08',
        'ended_at' => null,
    ]);
    Job::factory()->create([
        'title' => 'Web Developer',
        'company' => ['name' => 'Past Co', 'url' => 'https://past.example'],
        'started_at' => '2018-11-12',
        'ended_at' => '2022-05-06',
    ]);
    Job::factory()->create([
        'company' => ['name' => 'Piero Nanni', 'url' => 'https://www.pieronanni.me'],
        'ended_at' => null,
    ]);

    $page = visit('/about');
    $page->assertNoJavaScriptErrors();

    $person = graphNode(structuredDataGraph($page), 'Person');

    expect($person['worksFor'])->toBe([[
        '@type' => 'EmployeeRole',
        'roleName' => 'Backend Developer',
        'startDate' => '2024-01-08',
        'worksFor' => ['@type' => 'Organization', 'name' => 'Current Co', 'url' => 'https://current.example'],
    ]])->and($person['alumniOf'])->toBe([[
        '@type' => 'OrganizationRole',
        'roleName' => 'Web Developer',
        'startDate' => '2018-11-12',
        'endDate' => '2022-05-06',
        'alumniOf' => ['@type' => 'Organization', 'name' => 'Past Co', 'url' => 'https://past.example'],
    ]]);
});

it('describes every project as an item list on the projects page, whatever the filter', function (): void {
    Technology::factory()->create(['key' => '*', 'name' => 'All']);
    $laravel = Technology::factory()->create(['key' => 'laravel', 'name' => 'Laravel']);
    $job = Job::factory()->create();
    Project::factory()->for($job)->hasAttached($laravel)->create(['title' => 'Newer', 'published_at' => '2024-01-01']);
    Project::factory()->for($job)->create(['title' => 'Older', 'published_at' => '2020-01-01']);

    $page = visit('/projects?tech=laravel');
    $page->assertNoJavaScriptErrors();

    $graph = structuredDataGraph($page);
    $list = graphNode($graph, 'ItemList');

    expect(graphNode($graph, 'CollectionPage')['mainEntity'])->toBe(['@id' => $list['@id']])
        ->and($list['numberOfItems'])->toBe(2)
        ->and(collect($list['itemListElement'])->pluck('item.name')->all())->toBe(['Newer', 'Older']);
});

it('makes the project the main entity of its page and credits the employer', function (): void {
    $job = Job::factory()->create(['company' => ['name' => 'Agency', 'url' => 'https://agency.example']]);
    Project::factory()->for($job)->create([
        'title' => 'Worcester Bosch',
        'description' => str_repeat('word ', 60),
        'github' => 'https://github.com/example/repo',
    ]);

    $page = visit('/projects/worcester-bosch');
    $page->assertNoJavaScriptErrors();

    $graph = structuredDataGraph($page);
    $project = graphNode($graph, 'CreativeWork');

    expect(graphNode($graph, 'WebPage')['mainEntity'])->toBe(['@id' => $project['@id']])
        ->and($project['sourceOrganization'])->toBe(['@type' => 'Organization', 'name' => 'Agency', 'url' => 'https://agency.example'])
        ->and($project['subjectOf'])->toBe(['@type' => 'SoftwareSourceCode', 'codeRepository' => 'https://github.com/example/repo']);
});

it('makes the person the main entity of the contact page', function (): void {
    $page = visit('/contact');
    $page->assertNoJavaScriptErrors();

    $graph = structuredDataGraph($page);

    expect(graphNode($graph, 'ContactPage')['mainEntity'])->toBe(['@id' => graphNode($graph, 'Person')['@id']]);
});

it('outputs no structured data on noindex pages', function (): void {
    $page = visit('/this-page-does-not-exist');

    expect(structuredDataGraph($page))->toBeNull();
});
