import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { api } from "../api";

const CATEGORY_COLORS = {
  programming: "bg-violet-500",
  education: "bg-emerald-500",
  entertainment: "bg-pink-500",
  social: "bg-sky-500",
  news: "bg-amber-500",
  sports: "bg-orange-500",
  shopping: "bg-lime-500",
  reading: "bg-teal-500",
  productivity: "bg-blue-500",
  gaming: "bg-red-500",
  other: "bg-gray-400",
};

const CATEGORY_BADGE = {
  programming: "bg-violet-100 text-violet-700",
  education: "bg-emerald-100 text-emerald-700",
  entertainment: "bg-pink-100 text-pink-700",
  social: "bg-sky-100 text-sky-700",
  news: "bg-amber-100 text-amber-700",
  sports: "bg-orange-100 text-orange-700",
  shopping: "bg-lime-100 text-lime-700",
  reading: "bg-teal-100 text-teal-700",
  productivity: "bg-blue-100 text-blue-700",
  gaming: "bg-red-100 text-red-700",
  other: "bg-gray-100 text-gray-600",
};

function formatDwell(ms) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return `${hours}h ${rem}m`;
}

function formatLocalDateTime(isoString) {
  const d = new Date(isoString);
  return Number.isNaN(d.getTime())
    ? isoString
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function ProfileSkeleton() {
  return (
    <div className="space-y-4 animate-pulse-soft">
      <div className="h-4 bg-gray-200 rounded w-1/3" />
      <div className="flex gap-2">
        <div className="h-8 bg-gray-200 rounded-full w-28" />
        <div className="h-8 bg-gray-200 rounded-full w-32" />
        <div className="h-8 bg-gray-200 rounded-full w-24" />
      </div>
      <div className="grid grid-cols-3 gap-4 pt-2">
        <div className="h-14 bg-gray-200 rounded-lg" />
        <div className="h-14 bg-gray-200 rounded-lg" />
        <div className="h-14 bg-gray-200 rounded-lg" />
      </div>
    </div>
  );
}

function MatchesSkeleton() {
  return (
    <div className="space-y-3 animate-pulse-soft">
      <div className="h-20 bg-gray-100 rounded-lg border border-gray-100" />
      <div className="h-20 bg-gray-100 rounded-lg border border-gray-100" />
    </div>
  );
}

function CategoryBars({ categories }) {
  const maxMs = Math.max(...categories.map((c) => c.total_dwell_ms), 1);
  return (
    <div className="space-y-3 mt-4">
      <h3 className="text-sm font-medium text-gray-500">Time by category</h3>
      {categories.map((cat) => {
        const pct = Math.round((cat.total_dwell_ms / maxMs) * 100);
        return (
          <div key={cat.category}>
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span className="capitalize font-medium">{cat.category}</span>
              <span>{formatDwell(cat.total_dwell_ms)}</span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.other
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const { token, email, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  useDocumentTitle("Dashboard - Peer Matcher");

  const [profile, setProfile] = useState(null);
  const [matches, setMatches] = useState([]);
  const [strictness, setStrictness] = useState(0.5);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [matchesError, setMatchesError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadProfile = useCallback(async () => {
    setProfileError(null);
    setLoadingProfile(true);
    try {
      const data = await api.getProfile();
      setProfile(data);
      setLastUpdated(new Date());
    } catch (err) {
      setProfileError(err.message);
      showToast(err.message || "Could not load profile", "error");
    } finally {
      setLoadingProfile(false);
    }
  }, [showToast]);

  const fetchMatches = useCallback(async () => {
    setMatchesError(null);
    setLoadingMatches(true);
    try {
      const data = await api.getMatches(strictness);
      setMatches(data.matches);
      setLastUpdated(new Date());
    } catch (err) {
      setMatchesError(err.message);
      showToast(err.message || "Could not load matches", "error");
    } finally {
      setLoadingMatches(false);
    }
  }, [strictness, showToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  async function handleRefreshAll() {
    setRefreshing(true);
    try {
      const [p, m] = await Promise.all([
        api.getProfile(),
        api.getMatches(strictness),
      ]);
      setProfile(p);
      setMatches(m.matches);
      setProfileError(null);
      setMatchesError(null);
      setLastUpdated(new Date());
      showToast("Dashboard refreshed", "success");
    } catch (err) {
      showToast(err.message || "Refresh failed", "error");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        "This will permanently delete all your data and account. Continue?"
      )
    )
      return;
    setDeleting(true);
    try {
      await api.deleteMyData();
      showToast("Your data has been deleted.", "success");
      logout();
      navigate("/");
    } catch (err) {
      showToast(err.message || "Could not delete data", "error");
    } finally {
      setDeleting(false);
    }
  }

  function copyToken() {
    navigator.clipboard.writeText(token);
    setCopied(true);
    showToast("Token copied - paste it in the extension", "success");
    setTimeout(() => setCopied(false), 2000);
  }

  const hasProfileData =
    profile && profile.top_categories && profile.top_categories.length > 0;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-blue-600">Peer Matcher</h1>
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              to="/privacy"
              className="text-sm text-gray-500 hover:text-blue-600"
            >
              Privacy
            </Link>
            {lastUpdated && (
              <span className="text-xs text-gray-400 hidden sm:inline">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={refreshing}
              className="text-sm px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
            <span className="text-sm text-gray-500">{email}</span>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6 flex-1 w-full">
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Your Profile
          </h2>

          {loadingProfile ? (
            <ProfileSkeleton />
          ) : profileError ? (
            <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-medium mb-2">{profileError}</p>
              <button
                type="button"
                onClick={loadProfile}
                className="text-blue-600 font-medium hover:underline"
              >
                Try again
              </button>
            </div>
          ) : !hasProfileData ? (
            <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/80 p-8 text-center">
              <p className="text-gray-700 font-medium mb-2">
                No browsing data yet
              </p>
              <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
                Install the Peer Matcher Chrome extension, paste your token from
                below, browse a few sites for at least a few seconds each, then
                click <strong>Sync Now</strong> in the extension.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/privacy"
                  className="text-sm text-blue-600 hover:underline"
                >
                  Read how it works
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Top categories
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.top_categories.map((cat) => (
                    <span
                      key={cat.category}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        CATEGORY_BADGE[cat.category] || CATEGORY_BADGE.other
                      }`}
                    >
                      {cat.category} - {formatDwell(cat.total_dwell_ms)}
                    </span>
                  ))}
                </div>
              </div>

              <CategoryBars categories={profile.top_categories} />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <p className="text-sm text-gray-500">Peak time</p>
                  <p className="text-lg font-medium text-gray-900 capitalize">
                    {profile.peak_time_segment || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total tracked</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatDwell(profile.total_dwell_ms)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Last sync</p>
                  <p className="text-sm font-medium text-gray-900">
                    {profile.last_sync
                      ? formatLocalDateTime(profile.last_sync)
                      : "-"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Extension token
          </h2>
          <p className="text-sm text-gray-500 mb-3">
            Copy this token and paste it into the Peer Matcher Chrome extension
            to link your browsing data.
          </p>
          <div className="flex gap-2 flex-wrap sm:flex-nowrap">
            <input
              readOnly
              value={token}
              className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono bg-gray-50 truncate"
            />
            <button
              type="button"
              onClick={copyToken}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition whitespace-nowrap"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </section>

        <section className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="text-lg font-semibold text-gray-900">Your matches</h2>
          </div>

          <div className="mb-4">
            <label className="flex items-center justify-between text-sm text-gray-600 mb-1">
              <span>Strictness</span>
              <span className="font-medium">{strictness.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={strictness}
              onChange={(e) => setStrictness(parseFloat(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Loose</span>
              <span>Strict</span>
            </div>
          </div>

          {loadingMatches ? (
            <MatchesSkeleton />
          ) : matchesError ? (
            <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700">
              {matchesError}
            </div>
          ) : matches.length === 0 ? (
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-6 text-center">
              <p className="text-gray-700 font-medium mb-2">No matches yet</p>
              <p className="text-sm text-gray-500 mb-4 max-w-md mx-auto">
                {hasProfileData
                  ? "Try moving the strictness slider left (looser), or wait until another user has synced similar browsing patterns."
                  : "Build your profile first with the extension - then matches can appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {matches.map((m) => (
                <div
                  key={m.user_id}
                  className="border border-gray-100 rounded-lg p-4 hover:border-blue-100 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                    <span className="font-medium text-gray-900">{m.email}</span>
                    <span className="text-sm font-semibold text-blue-600">
                      {(m.score * 100).toFixed(0)}% match
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all"
                      style={{ width: `${m.score * 100}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-500">{m.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-xl shadow-sm p-6 border border-red-100">
          <h2 className="text-lg font-semibold text-red-600 mb-2">
            Data removal
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Permanently delete all your data and account. This cannot be undone.
          </p>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {deleting ? "Deleting…" : "Delete my data"}
          </button>
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-white py-4 px-4 text-center text-sm text-gray-500">
        <Link to="/privacy" className="hover:text-blue-600 mr-4">
          Privacy &amp; how it works
        </Link>
        <Link to="/" className="hover:text-blue-600">
          Home
        </Link>
      </footer>
    </div>
  );
}
