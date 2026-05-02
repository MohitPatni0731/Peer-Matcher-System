import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import SiteFooter from "../components/SiteFooter";

export default function Privacy() {
  useDocumentTitle("Privacy - Peer Matcher");

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="text-lg font-bold text-blue-600">
            Peer Matcher
          </Link>
          <Link
            to="/"
            className="text-sm text-gray-600 hover:text-blue-600"
          >
            ← Back home
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Privacy &amp; how it works
        </h1>
        <p className="text-gray-600 mb-8">
          This page explains what our class project collects, what it never
          collects, and how matching works - in plain language.
        </p>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">
            What we collect
          </h2>
          <ul className="list-disc pl-5 text-gray-700 space-y-2">
            <li>
              <strong>Domain only</strong> (e.g. <code className="bg-gray-100 px-1 rounded">github.com</code>) - not full URLs, paths, or query strings.
            </li>
            <li>
              <strong>Dwell time</strong> - how long you stayed on that domain, in milliseconds.
            </li>
            <li>
              <strong>Time-of-day segment</strong> - morning, afternoon, evening, or night (bucketed from the clock).
            </li>
            <li>
              <strong>Session ID</strong> - a random ID so events from the same browsing session can be grouped.
            </li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">
            What we never collect
          </h2>
          <ul className="list-disc pl-5 text-gray-700 space-y-2">
            <li>Full URLs, page titles, or page content</li>
            <li>Incognito / private browsing (the extension skips those tabs)</li>
            <li>Sensitive sites we block by default (e.g. banking, adult, gambling)</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">
            How matching works
          </h2>
          <p className="text-gray-700 mb-3">
            The backend turns your events into two simple profiles: time spent per
            <em> category</em> (programming, news, etc.) and time per <em>time of day</em>.
            We compare you to other users using cosine similarity and show the top
            matches above a strictness threshold you control.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">
            Your controls
          </h2>
          <ul className="list-disc pl-5 text-gray-700 space-y-2">
            <li>Turn logging on/off in the Chrome extension</li>
            <li>Clear local queued events in the extension</li>
            <li>Delete all server data and your account from the dashboard</li>
          </ul>
        </section>

        <p className="text-sm text-gray-500">
          This is an educational MVP - not a commercial product. For course demos
          only; do not use for real sensitive browsing.
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
