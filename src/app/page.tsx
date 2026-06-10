// src/app/page.tsx
import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-8 py-6 border-b">
        <div className="text-2xl font-bold text-blue-600">TravelEngine AI</div>
        <div className="space-x-4">
          <Link href="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-blue-600">
            Sign In
          </Link>
          <Link href="/register" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-8 py-20">
        <div className="text-center">
          <h1 className="text-5xl font-extrabold text-gray-900 tracking-tight mb-4">
            AI-Assisted <span className="text-blue-600">Dynamic Tour Pricing</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10">
            A production-grade revenue optimization system. Simulate competitor intelligence, 
            behavioral scoring, and human-in-the-loop AI markup recommendations.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/register" className="px-8 py-4 bg-gray-900 text-white font-semibold rounded-xl hover:bg-gray-800 transition">
              Launch Demo
            </Link>
            <Link href="https://github.com" className="px-8 py-4 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition">
              Documentation
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-24">
          <div className="p-6 border rounded-2xl bg-gray-50">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 text-blue-600 font-bold">01</div>
            <h3 className="text-lg font-bold mb-2">Competitor Intelligence</h3>
            <p className="text-sm text-gray-600">Simulated real-time scraping of Viator, Klook, and GYG prices with automated gap analysis.</p>
          </div>
          <div className="p-6 border rounded-2xl bg-gray-50">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4 text-green-600 font-bold">02</div>
            <h3 className="text-lg font-bold mb-2">Behavioral Scoring</h3>
            <p className="text-sm text-gray-600">Track user intent and price sensitivity to adjust markups dynamically based on session data.</p>
          </div>
          <div className="p-6 border rounded-2xl bg-gray-50">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4 text-purple-600 font-bold">03</div>
            <h3 className="text-lg font-bold mb-2">Safety-First AI</h3>
            <p className="text-sm text-gray-600">AI suggests, but deterministic rules and humans approve. Built-in price clamps and safety layers.</p>
          </div>
        </div>
      </main>

      {/* System Status Footer */}
      <footer className="fixed bottom-0 w-full bg-gray-50 border-t px-8 py-4 flex justify-between items-center text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500"></div>
          Engine Status: Operational
        </div>
        <div>Prisma 7.8.0 • Next.js 15 • PostgreSQL</div>
      </footer>
    </div>
  );
}