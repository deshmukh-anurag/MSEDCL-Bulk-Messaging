export function AuthLayout({ children }: React.PropsWithChildren) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 to-purple-900 p-5">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-2xl px-8 py-10">
          {/* Logo/Title */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              🚀 Bulk Messaging System
            </h1>
            <p className="text-sm text-gray-600">
              WhatsApp Messaging Platform
            </p>
          </div>
          
          {/* Auth Form Content */}
          {children}
        </div>
      </div>
    </div>
  );
}
