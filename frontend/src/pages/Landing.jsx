import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import SiteFooter from "../components/SiteFooter";

export default function Landing() {
  const { token } = useAuth();
  useDocumentTitle("Peer Matcher");

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-xl text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">Peer Matcher</h1>
          <p className="text-lg text-gray-600 mb-2">
            Privacy-preserving browser-based peer matching system
          </p>
          <p className="text-gray-500 mb-6">
            Discover users with similar browsing interests without compromising
            your privacy. Only domain-level data is ever collected, never full
            URLs, page titles, or content.
          </p>

          <p className="text-sm text-gray-600 mb-8">
            <Link to="/privacy" className="text-blue-600 font-medium hover:underline">
              How it works &amp; privacy →
            </Link>
          </p>

          <div className="flex flex-wrap gap-4 justify-center">
            {token ? (
              <Link
                to="/dashboard"
                className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
                >
                  Get Started
                </Link>
                <Link
                  to="/login"
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-white transition"
                >
                  Log In
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
