<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\ContactStoreRequest;
use App\Mail\Contact as MailContact;
use App\Models\Contact;
use App\Models\Country;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Mail;
use Throwable;

final class ContactController extends Controller
{
    /**
     * Store a newly created resource in storage.
     */
    public function store(ContactStoreRequest $request): RedirectResponse
    {
        $validated = $request->safe()->except(['recaptcha_token', 'privacy']);

        Contact::create($validated + [
            'country_id' => $this->resolveCountryId($request),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        try {
            Mail::queue(new MailContact($validated));
        } catch (Throwable $e) {
            report($e);

            return back()->with('error', 'Your message was saved, but the notification email could not be sent.');
        }

        return back()->with('success', 'Thank you! I\'ll get back to you shortly');
    }

    /**
     * Resolve the visitor's country from the Cloudflare geolocation header.
     * The header is ignored locally, where no Cloudflare proxy sits in front of the app.
     */
    private function resolveCountryId(ContactStoreRequest $request): ?int
    {
        $countryCode = $request->header('CF-IPCountry');

        if (app()->environment('local') || blank($countryCode)) {
            return null;
        }

        return Country::where('code', $countryCode)->value('id');
    }
}
