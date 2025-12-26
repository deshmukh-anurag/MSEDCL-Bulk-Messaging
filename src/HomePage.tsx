export function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 to-purple-900 p-5">
      <div className="text-center text-white max-w-4xl">
        <h1 className="text-5xl font-bold mb-5">🚀 Bulk Messaging System</h1>
        <p className="text-xl mb-10 opacity-90">
          Welcome to your WhatsApp bulk messaging platform
        </p>

        <div className="flex gap-5 justify-center mb-16 flex-wrap">
          <a
            href="/login"
            className="px-8 py-3.5 rounded-lg text-base font-semibold no-underline transition-all inline-block bg-white text-purple-600 hover:-translate-y-0.5 hover:opacity-90"
          >
            Login
          </a>
          <a
            href="/signup"
            className="px-8 py-3.5 rounded-lg text-base font-semibold no-underline transition-all inline-block bg-white/20 text-white border-2 border-white hover:-translate-y-0.5 hover:opacity-90"
          >
            Sign Up
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
            <h3 className="text-2xl mb-2.5">📱 WhatsApp Templates</h3>
            <p className="text-sm opacity-90 leading-relaxed">
              Create and manage approved WhatsApp message templates
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
            <h3 className="text-2xl mb-2.5">📊 Campaign Management</h3>
            <p className="text-sm opacity-90 leading-relaxed">
              Organize and track your bulk messaging campaigns
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20">
            <h3 className="text-2xl mb-2.5">📈 Analytics</h3>
            <p className="text-sm opacity-90 leading-relaxed">
              Monitor delivery rates and campaign performance
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
