<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="mask-icon" href="/safari-pinned-tab.svg" color="#5bbad5" />
    <meta name="msapplication-TileColor" content="#da532c" />
    <meta name="theme-color" content="#000000" />
    <link rel="preload" fetchpriority="high" href="/img/background.webp" as="image" type="image/webp" />

    <script defer src="https://hotjar.morpheus90.com/tracker/t.js"
        data-site="01a18401-20ac-73b3-93ca-3822526fd5df"></script>
    <script defer src="https://hotjar.morpheus90.com/analytics/a.js"
        data-site="01a18401-20ac-73b3-93ca-3822526fd5df"></script>
    {{-- Critical CSS: paints the LCP background (`.synt__background`) immediately.
    The full synt styles (animated neon lines) load later via layout.css.
    Allowed by style-src 'unsafe-inline' (no nonce on style-src by design). --}}
    <style>
        .synt {
            position: fixed;
            top: 0;
            height: 100vh;
            width: 100vw;
            z-index: -1
        }

        .synt__container {
            height: 100vh;
            display: flex;
            flex-direction: column
        }

        .synt__background {
            z-index: 2;
            background-image: url('/img/background.webp');
            background-repeat: no-repeat;
            background-size: cover;
            background-position: center bottom;
            height: 100%;
            max-height: 60%;
            margin-top: -1px
        }

        .synt__bottom {
            z-index: 1;
            height: 100%;
            max-height: 40%;
            background-color: #000
        }

        body:not(.homepage) .synt {
            filter: blur(8px)
        }
    </style>

    @if(app()->environment('production'))
        <link rel="preconnect" href="https://plausible.morpheus90.com">
        <link rel="dns-prefetch" href="https://plausible.morpheus90.com">
        <script async src="https://plausible.morpheus90.com/js/pa-zW8hPuhYuN-kmHicH0vbo.js"></script>
        <script @cspNonce>
            window.plausible = window.plausible || function () { (plausible.q = plausible.q || []).push(arguments) }, plausible.init = plausible.init || function (i) { plausible.o = i || {} };
            plausible.init()
        </script>
    @endif

    {!! \App\Helpers\GoogleFontsPreload::latinLinks() !!}
    @googlefonts(['nonce' => app('csp-nonce')])

    @viteReactRefresh
    @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
    <x-inertia::head>
        <title>{{ config('app.name', 'Laravel') }}</title>
    </x-inertia::head>
</head>

{{-- Layout sets the page's body class after hydration. The homepage and error page
classes change `.content-wrapper`/`main` layout, so render those server-side too,
otherwise the first paint shifts when the class arrives (CLS). --}}
<body @class([
    'homepage' => $page['component'] === 'welcome',
    'error' => $page['component'] === 'error',
])>
    <x-inertia::app />
    <div id="modal-root"></div>
</body>

</html>