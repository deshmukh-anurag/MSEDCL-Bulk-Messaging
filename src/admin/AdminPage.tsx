import { useState } from 'react';
import { useQuery } from 'wasp/client/operations';
import { getPendingUsers, getAllUsers, approveUser, rejectUser, deleteUser } from 'wasp/client/operations';
import { getIsAdmin } from 'wasp/client/operations';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function AdminPage() {
  const { data: isAdmin, isLoading: isCheckingAdmin } = useQuery(getIsAdmin);
  const { data: pendingUsers, refetch: refetchPending } = useQuery(getPendingUsers);
  const { data: allUsers, refetch: refetchAll } = useQuery(getAllUsers);
  
  const [activeTab, setActiveTab] = useState<'pending' | 'all'>('pending');

  if (isCheckingAdmin) {
    return <div className="p-8">Loading...</div>;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h2>
            <p className="text-gray-600">You do not have admin privileges.</p>
          </div>
        </Card>
      </div>
    );
  }

  const handleApprove = async (userId: number) => {
    try {
      await approveUser({ userId });
      alert('User approved successfully!');
      refetchPending();
      refetchAll();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleReject = async (userId: number) => {
    if (!confirm('Are you sure you want to revoke approval for this user?')) return;
    
    try {
      await rejectUser({ userId });
      alert('User approval revoked!');
      refetchPending();
      refetchAll();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  const handleDelete = async (userId: number, email: string) => {
    if (!confirm(`Are you sure you want to delete user: ${email}?`)) return;
    
    try {
      await deleteUser({ userId });
      alert('User deleted successfully!');
      refetchPending();
      refetchAll();
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">👨‍💼 Admin Panel</h1>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <Button
            onClick={() => setActiveTab('pending')}
            variant={activeTab === 'pending' ? 'default' : 'outline'}
          >
            Pending Approvals {pendingUsers?.length ? `(${pendingUsers.length})` : ''}
          </Button>
          <Button
            onClick={() => setActiveTab('all')}
            variant={activeTab === 'all' ? 'default' : 'outline'}
          >
            All Users
          </Button>
        </div>

    

        {/* All Users */}
        {activeTab === 'all' && (
          <Card>
            <h2 className="text-xl font-bold mb-4">All Users</h2>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {allUsers?.map((user: any) => (
                    <tr key={user.id}>
                      <td className="px-4 py-3 text-sm text-gray-900">{user.email}</td>
                      <td className="px-4 py-3 text-sm">
                        <Badge variant="secondary">
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {user.isApproved ? (
                          <Badge variant="secondary">✓ Approved</Badge>
                        ) : (
                          <Badge variant="secondary">⏳ Pending</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {user.role !== 'ADMIN' && (
                          <div className="flex gap-2">
                            {user.isApproved ? (
                              <Button onClick={() => handleReject(user.id)} size="sm" variant="outline">
                                Revoke
                              </Button>
                            ) : (
                              <Button onClick={() => handleApprove(user.id)} size="sm">
                                Approve
                              </Button>
                            )}
                            <Button onClick={() => handleDelete(user.id, user.email)} size="sm" variant="danger">
                              Delete
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default AdminPage;
