import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";

const CATEGORY_COLORS = {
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

export default function Dashboard() {
  const { token, email, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [matches, setMatches] = useState([]);
  const [strictness, setStrictness] = useState(0.5);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.getProfile().then(setProfile).catch(console.error).finally(() => setLoadingProfile(false));
  }, []);

  const fetchMatches = useCallback(() => {
    setLoadingMatches(true);
    api.getMatches(strictness)
      .then((data) => setMatches(data.matches))
      .catch(console.error)
      .finally(() => setLoadingMatches(false));
  }, [strictness]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  async function handleDelete() {
    if (!window.confirm("This will permanently delete all your data and account. Continue?")) return;
    try {
      await api.deleteMyData();
      logout();
      navigate("/");
    } catch (err) {
      alert("Error deleting data: " + err.message);
    }
  }

  function copyToken() {
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-blue-600">Peer Matcher</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">{email}</span>
            <button
              onClick={() => { logout(); navigate("/"); }}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Profile Card */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Profile</h2>

          {loadingProfile ? (
            <p className="text-gray-400">Loading profile...</p>
          ) : !profile || profile.top_categories.length === 0 ? (
            <p className="text-gray-400">
              No browsing data yet. Install the Chrome extension and browse the
              web to build your profile.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Top categories */}
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Top Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {profile.top_categories.map((cat) => (
                    <span
                      key={cat.category}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.other}`}
                    >
                      {cat.category} — {formatDwell(cat.total_dwell_ms)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Peak Time</p>
                  <p className="text-lg font-medium text-gray-900 capitalize">
                    {profile.peak_time_segment || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Tracked</p>
                  <p className="text-lg font-medium text-gray-900">
                    {formatDwell(profile.total_dwell_ms)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Last Sync</p>
                  <p className="text-sm font-medium text-gray-900">
                    {profile.last_sync
                      ? new Date(profile.last_sync).toLocaleString()
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Extension Token */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Extension Token
          </h2>
          <p className="text-sm text-gray-500 mb-3">
            Copy this token and paste it into the Peer Matcher Chrome extension
            to link your browsing data.
          </p>
          <div className="flex gap-2">
            <input
              readOnly
              value={token}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono bg-gray-50 truncate"
            />
            <button
              onClick={copyToken}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition whitespace-nowrap"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </section>

        {/* Matches */}
        <section className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Your Matches</h2>
          </div>

          {/* Strictness slider */}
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
            <p className="text-gray-400">Finding matches...</p>
          ) : matches.length === 0 ? (
            <p className="text-gray-400">
              No matches found. Try lowering the strictness or wait for more
              users to join.
            </p>
          ) : (
            <div className="space-y-3">
              {matches.map((m) => (
                <div
                  key={m.user_id}
                  className="border border-gray-100 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">{m.email}</span>
                    <span className="text-sm font-semibold text-blue-600">
                      {(m.score * 100).toFixed(0)}% match
                    </span>
                  </div>
                  {/* Score bar */}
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

        {/* Danger Zone */}
        <section className="bg-white rounded-xl shadow-sm p-6 border border-red-100">
          <h2 className="text-lg font-semibold text-red-600 mb-2">
            Data Removal
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Permanently delete all your data and account. This cannot be undone.
          </p>
          <button
            onClick={handleDelete}
            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition"
          >
            Delete My Data
          </button>
        </section>
      </main>
    </div>
  );
}
