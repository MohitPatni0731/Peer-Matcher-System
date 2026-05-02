import SiteFooter from "./SiteFooter";

export default function AuthPageLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4 py-8">{children}</div>
      <SiteFooter />
    </div>
  );
}
