<?php

declare(strict_types=1);

namespace App\Actions;

use App\Models\Job;
use App\Models\Project;
use Fagus\Laravel\Facades\Fagus;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Uri;

final class RenderCv
{
    /**
     * The company name of the freelance job, whose projects are listed as side projects.
     */
    private const string FREELANCE_COMPANY_NAME = 'Piero Nanni';

    /**
     * UTM parameters added to selected project links, so visits from the CV show up in analytics.
     *
     * @var array{utm_source: string, utm_medium: string, utm_campaign: string}
     */
    private const array UTM_PARAMETERS = [
        'utm_source' => 'cv',
        'utm_medium' => 'pdf',
        'utm_campaign' => 'selected_projects',
    ];

    /**
     * Render the CV to PDF bytes with Fagus, a browserless HTML/CSS to PDF
     * engine. It never fetches remote URLs or runs scripts, so the page needs
     * no extra network sandboxing.
     */
    public function pdf(): string
    {
        return Fagus::html($this->html())->render()->bytes();
    }

    /**
     * Render the CV HTML. The freelance job is pulled out of the employment
     * timeline so its projects appear in their own "Selected Projects" section.
     */
    public function html(): string
    {
        $jobs = $this->jobsWithProjectsAndTechnologies();
        $freelanceJob = $jobs->first(fn (Job $job): bool => ($job->company['name'] ?? null) === self::FREELANCE_COMPANY_NAME);
        $selectedProjects = $freelanceJob?->projects->where('is_visible_in_cv', true) ?? collect();

        return view('pdf.cv-tailwind', [
            'employmentJobs' => $jobs->reject(fn (Job $job): bool => $job->is($freelanceJob)),
            'selectedProjects' => $selectedProjects,
            'selectedProjectUrls' => $selectedProjects->mapWithKeys(fn (Project $project): array => [
                $project->id => $this->withCvTracking((string) $project->url),
            ]),
            'fontFaces' => $this->embeddedFontFaces(),
        ])->render();
    }

    /**
     * Tag a link with UTM parameters so analytics attribute the visit to the
     * CV. Existing query parameters and fragments are kept. Empty URLs and
     * Wayback Machine snapshots are returned untouched, since a query string
     * would change which page the archive looks up.
     */
    private function withCvTracking(string $url): string
    {
        $uri = Uri::of($url);

        if ($url === '' || $uri->host() === 'web.archive.org') {
            return $url;
        }

        return (string) $uri->withQuery(self::UTM_PARAMETERS);
    }

    /**
     * The `cv` Google Fonts set (fetched by `php artisan google-fonts:fetch`)
     * as @font-face rules with the font files embedded as data URIs. Fagus
     * never loads remote URLs, so the files must travel inside the HTML.
     * Returns an empty string when the fonts have not been fetched yet.
     */
    private function embeddedFontFaces(): string
    {
        $disk = Storage::disk(config('google-fonts.disk'));
        $directory = config('google-fonts.path') . '/' . mb_substr(md5((string) config('google-fonts.fonts.cv')), 0, 10);

        if (! $disk->exists("{$directory}/fonts.css")) {
            return '';
        }

        return (string) preg_replace_callback(
            '/url\(([^)]+)\)/',
            function (array $match) use ($disk, $directory): string {
                $file = $directory . '/' . basename(mb_trim($match[1], '\'"'));

                return $disk->exists($file)
                    ? 'url(data:font/woff2;base64,' . base64_encode((string) $disk->get($file)) . ')'
                    : $match[0];
            },
            (string) $disk->get("{$directory}/fonts.css"),
        );
    }

    /**
     * @return Collection<int, Job>
     */
    private function jobsWithProjectsAndTechnologies(): Collection
    {
        return Cache::remember(
            PurgeCache::key(PurgeCache::JOBS_WITH_PROJECTS_TECHNOLOGIES),
            PurgeCache::TTL,
            function () {
                return Job::query()->with('projects.technologies')->orderBy('started_at', 'desc')->get();
            }
        );
    }
}
