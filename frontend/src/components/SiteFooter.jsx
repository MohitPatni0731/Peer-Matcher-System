import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-gray-200 bg-white/80 py-4 px-4 text-center text-sm text-gray-500">
      <Link to="/" className="hover:text-blue-600 mr-4">
        Home
      </Link>
      <Link to="/privacy" className="hover:text-blue-600 mr-4">
        Privacy &amp; how it works
      </Link>
      <span className="text-gray-400">Peer Matcher - class project</span>
    </footer>
  );
}
