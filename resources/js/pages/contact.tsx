import type { FormComponentRef } from '@inertiajs/core'
import { Form, Link, usePage } from '@inertiajs/react'
import { m } from 'framer-motion'
import { type MouseEvent, useCallback, useRef, useState } from 'react'
import InputError from '@/components/input-error'
import { Meta } from '@/components/meta'
import SpotifyEmbed from '@/components/spotify-embed'
import { useIsClient } from '@/hooks/use-is-client'
import { useRecaptcha } from '@/hooks/use-recaptcha'
import { Layout } from '@/layouts/layout'
import { trackEvent } from '@/lib/analytics'
import '../../css/_form.scss'
import { contact, home, privacyPolicy } from '@/routes'
import { store } from '@/routes/contact'
import type { SharedData } from '@/types'

const ANIMATION_DURATION = 0.3
const ANIMATION_DELAYS = [0, 0.2] as const
const SPOTIFY_URL = 'https://open.spotify.com/embed/playlist/3SjvhmS9oUWxUZehcyhYrT?utm_source=generator&theme=1'
const SPOTIFY_IFRAME_HEIGHT = 380
const RECAPTCHA_ACTION = 'contact'
const NAME_MAX_LENGTH = 255
const EMAIL_MAX_LENGTH = 255
const MESSAGE_MAX_LENGTH = 1000
// Field names in visual order, mapped to their input ids, so focus lands on the topmost error.
const FIELD_IDS: Record<string, string> = {
    name: 'field_name',
    email: 'field_email',
    message: 'field_message',
    privacy: 'privacy',
}

const motionVariants = {
    initial: { y: 10, opacity: 0 },
    animate: { y: 0, opacity: 1 },
}

export default function Contact() {
    const { flash } = usePage<SharedData>().props
    // Computed on the client only: the weekday depends on the visitor's clock,
    // so rendering it during SSR would risk a hydration mismatch. SSR says "day" instead.
    const currentDay = useIsClient() ? new Date().toLocaleDateString('en-GB', { weekday: 'long' }).toLowerCase() : 'day'

    const executeRecaptcha = useRecaptcha(RECAPTCHA_ACTION)
    const formRef = useRef<FormComponentRef>(null)
    const recaptchaTokenRef = useRef('')
    const [recaptchaError, setRecaptchaError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [messageLength, setMessageLength] = useState(0)

    // The token is fetched asynchronously, which the <Form> submit event
    // cannot await, so the button drives the submission itself: validate the
    // fields natively, resolve a fresh token, then submit programmatically.
    // `isSubmitting` covers the token round-trip and the request itself. The button
    // uses aria-disabled rather than disabled, so it keeps keyboard focus meanwhile.
    const submitWithRecaptcha = useCallback(
        async (event: MouseEvent<HTMLButtonElement>) => {
            event.preventDefault()

            const formElement = event.currentTarget.form

            if (isSubmitting || (formElement && !formElement.reportValidity())) {
                return
            }

            setIsSubmitting(true)
            setRecaptchaError('')

            try {
                recaptchaTokenRef.current = await executeRecaptcha()
            } catch {
                setRecaptchaError('The captcha could not be loaded. Please refresh the page and try again.')
                trackEvent('Contact Failed', { reason: 'recaptcha_load' })
                setIsSubmitting(false)

                return
            }

            formRef.current?.submit()
        },
        [executeRecaptcha, isSubmitting],
    )

    const focusFirstInvalidField = useCallback((errors: Record<string, string>) => {
        const firstInvalidField = Object.keys(FIELD_IDS).find((field) => errors[field])

        trackEvent('Contact Failed', { reason: errors.recaptcha_token ? 'recaptcha' : 'validation' })

        if (firstInvalidField) {
            document.getElementById(FIELD_IDS[firstInvalidField])?.focus()
        }
    }, [])

    return (
        <Layout className="contact">
            <Meta
                url={contact().url}
                description="Get in touch with Piero Nanni, a full-stack developer based in London specialising in Laravel, React and WordPress."
                title="Contact: Laravel & React Developer in London"
                pageType="ContactPage"
                breadcrumbs={[
                    { name: 'Home', url: home().url },
                    { name: 'Contact', url: contact().url },
                ]}
            />

            <h1 className="text-center">Get in touch</h1>
            <p className="contact__subtitle text-center">Piero Nanni, Laravel &amp; React developer in London</p>

            <div className="d-flex">
                <m.div
                    className="contact__main"
                    initial={motionVariants.initial}
                    animate={motionVariants.animate}
                    transition={{ duration: ANIMATION_DURATION, delay: ANIMATION_DELAYS[0] }}
                >
                    <p>
                        Have a project in mind, need help with an existing Laravel or React app, or just want to say hello? Tell me what you&#39;re
                        working on, your timeline and, if you have one, a rough budget. I usually reply within a couple of working days.
                    </p>

                    <Form
                        {...store.form()}
                        ref={formRef}
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        transform={(data) => ({ ...data, recaptcha_token: recaptchaTokenRef.current })}
                        onSuccess={(page) => {
                            setMessageLength(0)

                            if ((page.props.flash as SharedData['flash'] | undefined)?.error) {
                                trackEvent('Contact Failed', { reason: 'server' })
                            } else {
                                trackEvent('Contact Submitted')
                            }
                        }}
                        onError={focusFirstInvalidField}
                        onFinish={() => setIsSubmitting(false)}
                        className="form"
                    >
                        {({ processing, errors, wasSuccessful }) => (
                            <>
                                <div className="d-flex">
                                    <div className="form__field">
                                        <label htmlFor="field_name">Name</label>
                                        <input
                                            name="name"
                                            id="field_name"
                                            type="text"
                                            placeholder="John Doe"
                                            autoComplete="name"
                                            maxLength={NAME_MAX_LENGTH}
                                            aria-invalid={errors.name ? true : undefined}
                                            aria-describedby={errors.name ? 'field_name_error' : undefined}
                                            required
                                        />
                                        <InputError id="field_name_error" className="mt-2" message={errors.name} />
                                    </div>

                                    <div className="form__field">
                                        <label htmlFor="field_email">Email</label>
                                        <input
                                            name="email"
                                            id="field_email"
                                            type="email"
                                            placeholder="john@doe.com"
                                            autoComplete="email"
                                            maxLength={EMAIL_MAX_LENGTH}
                                            aria-invalid={errors.email ? true : undefined}
                                            aria-describedby={errors.email ? 'field_email_error' : undefined}
                                            required
                                        />
                                        <InputError id="field_email_error" className="mt-2" message={errors.email} />
                                    </div>
                                </div>

                                <div className="form__field">
                                    <label htmlFor="field_message">Message</label>
                                    <textarea
                                        name="message"
                                        id="field_message"
                                        placeholder="Tell me about your project…"
                                        maxLength={MESSAGE_MAX_LENGTH}
                                        onChange={(event) => setMessageLength(event.currentTarget.value.length)}
                                        aria-invalid={errors.message ? true : undefined}
                                        aria-describedby={['field_message_counter', errors.message ? 'field_message_error' : null]
                                            .filter(Boolean)
                                            .join(' ')}
                                        required
                                    />
                                    <p id="field_message_counter" className="form__counter">
                                        {messageLength} / {MESSAGE_MAX_LENGTH} characters
                                    </p>
                                    <InputError id="field_message_error" className="mt-2" message={errors.message} />
                                </div>

                                <div className="form__footer">
                                    <div>
                                        <label htmlFor="privacy" className="form__consent">
                                            <input
                                                name="privacy"
                                                id="privacy"
                                                type="checkbox"
                                                aria-invalid={errors.privacy ? true : undefined}
                                                aria-describedby={errors.privacy ? 'privacy_error' : undefined}
                                                required
                                            />
                                            <span>
                                                I agree to the <Link href={privacyPolicy().url}>Privacy Policy</Link>
                                            </span>
                                        </label>
                                        <InputError id="privacy_error" className="mt-2" message={errors.privacy} />
                                    </div>

                                    <button className="button" type="submit" onClick={submitWithRecaptcha} aria-disabled={processing || isSubmitting}>
                                        {processing || isSubmitting ? 'Sending…' : 'Send'}
                                    </button>
                                </div>

                                <InputError id="recaptcha_error" className="mt-2" message={recaptchaError || errors.recaptcha_token} />

                                {/* Required by Google when the reCAPTCHA badge is hidden or moved. */}
                                <p className="contact__recaptcha">
                                    This site is protected by reCAPTCHA and the Google{' '}
                                    <a href="https://policies.google.com/privacy" rel="noopener noreferrer" target="_blank">
                                        Privacy Policy
                                    </a>{' '}
                                    and{' '}
                                    <a href="https://policies.google.com/terms" rel="noopener noreferrer" target="_blank">
                                        Terms of Service
                                    </a>{' '}
                                    apply.
                                </p>

                                {/* Always mounted: an aria-live region that only appears once the
                                    message does is usually missed by screen readers. */}
                                <p aria-live="polite" className="contact__flash contact__flash--success">
                                    {wasSuccessful && !flash.error ? flash.success : ''}
                                </p>

                                {wasSuccessful && flash.error ? (
                                    <p role="alert" className="contact__flash contact__flash--error">
                                        {flash.error}
                                    </p>
                                ) : null}
                            </>
                        )}
                    </Form>
                </m.div>

                <m.aside
                    className="contact__aside"
                    initial={motionVariants.initial}
                    animate={motionVariants.animate}
                    transition={{ duration: ANIMATION_DURATION, delay: ANIMATION_DELAYS[1] }}
                >
                    <p>While you wait for my reply, treat yourself to some good music from my personal playlist.</p>
                    <SpotifyEmbed src={SPOTIFY_URL} height={SPOTIFY_IFRAME_HEIGHT} title="Piero's personal Spotify playlist" />
                    <p>Looking forward to hearing from you, and have a wonderful {currentDay}!</p>
                </m.aside>
            </div>
        </Layout>
    )
}
