import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { logout } from 'wasp/client/auth';
import { useAuth } from 'wasp/client/auth';

export function PendingApprovalPage() {
  const { data: user } = useAuth();

  const handleLogout = async () => {
    await logout();
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-md">
        <div className="text-center py-8 px-6">
          <div className="text-6xl mb-4">⏳</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Account Pending Approval
          </h2>
          <p className="text-gray-600 mb-6">
            Your account has been created successfully, but it requires administrator approval before you can access the system.
          </p>
          <p className="text-gray-600 mb-6">
            You will receive an email notification once your account has been approved.
          </p>
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-6">
            <p className="text-sm text-blue-900">
              <strong>Need immediate access?</strong><br />
              Contact the system administrator
              {user?.email && (
                <>
                  <br />
                  <span className="text-xs text-blue-700">Registered as: {user.email}</span>
                </>
              )}
            </p>
          </div>
          <Button onClick={handleLogout} variant="danger" className="w-full">
            Logout
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default PendingApprovalPage;
