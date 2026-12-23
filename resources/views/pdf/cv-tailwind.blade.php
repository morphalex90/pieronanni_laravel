@php
    $skillGroups = [
        'Languages' => ['PHP', 'JavaScript', 'TypeScript', 'SQL', 'HTML5', 'CSS3 / Sass', 'BEM'],
        'Back-end' => ['Laravel', 'REST APIs', 'MySQL', 'Redis', 'Queues', 'Filament', 'Stripe', 'WebSockets'],
        'Front-end' => ['React', 'Next.js', 'Inertia.js', 'Tailwind CSS', 'Vite', 'Bootstrap', 'jQuery'],
        'CMS & Platforms' => ['WordPress (Gutenberg, ACF)', 'Drupal', 'Headless CMS (Storyblok)'],
        'Tools & DevOps' => ['Git', 'Docker', 'CI/CD', 'AWS (S3)', 'Linux / Shell', 'Testing (Pest, PHPUnit)'],
    ];

    $keywords = collect($skillGroups)->flatten()->implode(', ');
@endphp
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    {{-- Inlined so the renderer needs no network access (all http(s) requests are blocked). --}}
    <style>
        {!! Illuminate\Support\Facades\Vite::content('resources/css/app.css') !!}
    </style>
    <title>Piero Nanni - Full-Stack Laravel Developer CV</title>
    {{-- Fagus maps these to the PDF Author, Subject and Keywords that CV parsers read. --}}
    <meta name="author" content="Piero Nanni">
    <meta name="description"
        content="CV of Piero Nanni, Full-Stack Laravel Developer (PHP, React, Next.js, TypeScript) based in London, UK.">
    <meta name="keywords" content="{{ $keywords }}">
    {{-- Lato and Playfair Display, embedded as data URIs by App\Actions\RenderCv. --}}
    <style>
        {!! $fontFaces ?? '' !!}
    </style>

    <style>
        @page {
            size: A4;
            margin: 0;
        }

        body {
            font-family: 'Lato', sans-serif;
            color: #1C1C1C;
            font-size: 12.5px;
            line-height: 1.45;
        }

        h1 {
            font-family: 'Playfair Display', serif;
        }

        .section-title {
            color: #1A5276;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.02em;
            padding-bottom: 4px;
            border-bottom: 2px solid #AED6F1;
            margin-bottom: 10px;
        }

        .job-bullets ul {
            list-style: disc;
            list-style-position: outside;
            padding-left: 14px;
        }

        .job-bullets li {
            font-size: 12.5px;
            font-weight: 400;
            margin-top: 2px;
        }

        .keep-together {
            break-inside: avoid;
        }

        .keep-with-next {
            break-after: avoid;
        }
    </style>
</head>

<body>
    <div class="mx-auto w-[210mm] bg-white">

        <header class="flex items-end justify-between gap-6 bg-[#1A5276] px-[12mm] py-[7mm]">
            <div>
                <h1 class="text-[40px] leading-none tracking-tight text-white">Piero Nanni</h1>
                <p class="mt-2 text-[15px] text-[#BFD9F0]">Full-Stack Laravel Developer · PHP, React, Next.js,
                    TypeScript</p>
            </div>
            <div class="shrink-0 space-y-0.5 text-right text-[11.5px] text-white/90">
                <p>London, UK · Full UK right to work (ILR)</p>
                <p>+44 7724 146851 · <a href="mailto:piero.nanni@gmail.com">piero.nanni@gmail.com</a></p>
                <p><a href="https://www.linkedin.com/in/piero-nanni-87407193">linkedin.com/in/piero-nanni-87407193</a>
                </p>
                <p><a href="https://pieronanni.me">pieronanni.me</a> · <a
                        href="https://github.com/morphalex90">github.com/morphalex90</a></p>
            </div>
        </header>

        <main class="space-y-6 px-[12mm] py-[8mm]">

            <section>
                <h2 class="section-title">Summary</h2>
                <p>
                    Full-stack developer with 10 years of experience building and optimising web applications
                    with PHP, Laravel, React, Next.js and TypeScript. Comfortable owning projects end-to-end, from
                    REST API design and database modelling to front-end implementation, performance, SEO and
                    CI/CD deployment.
                </p>
            </section>

            <section>
                <h2 class="section-title">Skills</h2>
                <dl class="space-y-1 text-[12px]">
                    @foreach ($skillGroups as $groupName => $skills)
                        <div class="flex gap-3">
                            <dt class="w-[42mm] shrink-0 font-bold text-[#555555]">{{ $groupName }}</dt>
                            <dd>{{ implode(' · ', $skills) }}</dd>
                        </div>
                    @endforeach
                </dl>
            </section>

            <section>
                <h2 class="section-title">Experience</h2>
                <div class="space-y-5">
                    @foreach ($employmentJobs as $job)
                    <article>
                        <div class="keep-together flex items-baseline justify-between gap-2">
                            <p class="text-[14px]">
                                <span class="font-bold">{{ mb_trim($job->title) }}</span>
                                <span class="text-[#cccccc]"> | </span>
                                <a href="{{ $job->company['url'] }}"
                                    class="font-bold text-[#1A5276]">{{ $job->company['name'] }}</a>
                                <span class="text-[12px] text-[#888888]"> · {{ $job->location }}</span>
                            </p>
                            <p class="shrink-0 text-[11px] text-[#555555]">
                                {{ Carbon\Carbon::parse($job->started_at)->format('M Y') }} -
                                {{ $job->ended_at ? Carbon\Carbon::parse($job->ended_at)->format('M Y') : 'Present' }}
                            </p>
                        </div>

                        <div class="job-bullets mt-1.5">
                            {!! parseMarkdownWithClasses($job->description_cv) !!}
                        </div>

                        @php($cvProjects = $job->projects->where('is_visible_in_cv', true))
                        @if ($cvProjects->isNotEmpty())
                            <div class="mt-2 border-l-2 border-[#AED6F1] pl-2.5">
                                <p class="keep-with-next text-[10.5px] font-bold uppercase text-[#555555]">Key projects</p>
                                <ul class="mt-0.5 space-y-0.5 text-[12px]">
                                    @foreach ($cvProjects as $project)
                                        <li>
                                            <a href="{{ $project->url }}"
                                                class="font-bold text-[#1A5276]">{{ $project->title }}</a>
                                            <span class="text-[#555555]"> - {{ $project->description_cv }}</span>
                                        </li>
                                    @endforeach
                                </ul>
                            </div>
                        @endif
                    </article>
                    @endforeach
                </div>
            </section>

            @if ($selectedProjects->isNotEmpty())
                <section>
                    <h2 class="section-title">Selected Projects</h2>
                    <div class="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
                        @foreach ($selectedProjects as $project)
                            <div class="keep-together">
                                <p>
                                    <a href="{{ $selectedProjectUrls[$project->id] }}"
                                        class="font-bold text-[#1A5276]">{{ $project->title }}</a>
                                    @if ($project->published_at)
                                        <span class="text-[#888888]"> ·
                                            {{ Carbon\Carbon::parse($project->published_at)->format('Y') }}</span>
                                    @endif
                                </p>
                                <p class="text-[#555555]">{{ $project->description_cv }}</p>
                            </div>
                        @endforeach
                    </div>
                </section>
            @endif

            <div class="keep-together flex gap-10">
                <section class="flex-1">
                    <h2 class="section-title">Education</h2>
                    <ul class="space-y-1 text-[12px]">
                        <li><span class="font-bold">Web Analytics</span><span class="text-[#555555]"> · Mb Web, Milan ·
                                2018</span></li>
                        <li><span class="font-bold">HTML / CSS Course</span><span class="text-[#555555]"> · CdS Bologna
                                · 2014</span></li>
                    </ul>
                </section>
                <section class="w-[60mm]">
                    <h2 class="section-title">Languages</h2>
                    <ul class="space-y-1 text-[12px]">
                        <li><span class="font-bold">Italian</span> · Native</li>
                        <li><span class="font-bold">English</span> · Fluent</li>
                        <li><span class="font-bold">Spanish</span> · Basic</li>
                    </ul>
                </section>
            </div>
        </main>
    </div>
</body>

</html>