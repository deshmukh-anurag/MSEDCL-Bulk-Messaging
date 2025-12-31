import { useState } from 'react';
import { useQuery } from 'wasp/client/operations';
import { getPendingUsers, getAllUsers, approveUser, rejectUser, deleteUser } from 'wasp/client/operations';
import { getIsAdmin, getCampaignStats, getMessageLogs } from 'wasp/client/operations';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function AdminPage() {
  const { data: isAdmin, isLoading: isCheckingAdmin } = useQuery(getIsAdmin);
  const { data: pendingUsers, refetch: refetchPending } = useQuery(getPendingUsers);
  const { data: allUsers, refetch: refetchAll } = useQuery(getAllUsers);
  const { data: campaigns } = useQuery(getCampaignStats);
  
  const [activeTab, setActiveTab] = useState<'pending' | 'all' | 'campaigns' | 'logs'>('pending');
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);
  const { data: messageLogs } = useQuery(getMessageLogs, 
    { campaignId: selectedCampaignId! }, 
    { enabled: !!selectedCampaignId }
  );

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
          <Button
            onClick={() => setActiveTab('campaigns')}
            variant={activeTab === 'campaigns' ? 'default' : 'outline'}
          >
            Campaigns {campaigns?.length ? `(${campaigns.length})` : ''}
          </Button>
          <Button
            onClick={() => {
              setActiveTab('logs');
              if (campaigns && campaigns.length > 0 && !selectedCampaignId) {
                setSelectedCampaignId(campaigns[0].id);
              }
            }}
            variant={activeTab === 'logs' ? 'default' : 'outline'}
          >
            Message Logs
          </Button>
        </div>

        {/* Pending Approvals */}
        {activeTab === 'pending' && (
          <Card>
            <h2 className="text-xl font-bold mb-4">Pending User Approvals</h2>
            
            {!pendingUsers || pendingUsers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No pending approvals</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingUsers.map((user: any) => (
                  <div key={user.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{user.email}</p>
                      <p className="text-sm text-gray-500">
                        Signed up: {new Date(user.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => handleApprove(user.id)} size="sm">
                        ✓ Approve
                      </Button>
                      <Button onClick={() => handleDelete(user.id, user.email)} size="sm" variant="danger">
                        ✗ Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Campaigns */}
        {activeTab === 'campaigns' && (
          <Card>
            <h2 className="text-xl font-bold mb-4">All Campaigns</h2>
            
            {!campaigns || campaigns.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No campaigns found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Campaign Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Template</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sent</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Failed</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Skipped</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Success Rate</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {campaigns.map((campaign: any) => (
                      <tr key={campaign.id}>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{campaign.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{campaign.templateName}</td>
                        <td className="px-4 py-3 text-sm">
                          <Badge variant={campaign.status === 'Completed' ? 'secondary' : 'secondary'}>
                            {campaign.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">{campaign.total}</td>
                        <td className="px-4 py-3 text-sm text-green-600 font-medium">{campaign.sent}</td>
                        <td className="px-4 py-3 text-sm text-red-600 font-medium">{campaign.failed}</td>
                        <td className="px-4 py-3 text-sm text-yellow-600 font-medium">{campaign.skipped}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{campaign.successRate}%</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {new Date(campaign.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Button 
                            onClick={() => {
                              setSelectedCampaignId(campaign.id);
                              setActiveTab('logs');
                            }} 
                            size="sm" 
                            variant="outline"
                          >
                            View Logs
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {/* Message Logs */}
        {activeTab === 'logs' && (
          <Card>
            <div className="mb-4">
              <h2 className="text-xl font-bold mb-2">Message Logs</h2>
              
              {/* Campaign Selector */}
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium text-gray-700">Select Campaign:</label>
                <select
                  value={selectedCampaignId || ''}
                  onChange={(e) => setSelectedCampaignId(Number(e.target.value))}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="">-- Select a campaign --</option>
                  {campaigns?.map((campaign: any) => (
                    <option key={campaign.id} value={campaign.id}>
                      {campaign.name} ({campaign.total} messages)
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            {!selectedCampaignId ? (
              <div className="text-center py-8 text-gray-500">
                <p>Please select a campaign to view message logs</p>
              </div>
            ) : !messageLogs || messageLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No message logs found for this campaign</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Error</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sent At</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {messageLogs.map((log: any) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 text-sm font-mono text-gray-900">{log.phone}</td>
                        <td className="px-4 py-3 text-sm">
                          <Badge 
                            variant={
                              log.status === 'Sent' ? 'secondary' : 
                              log.status === 'Failed' ? 'secondary' : 
                              'secondary'
                            }
                            className={
                              log.status === 'Sent' ? 'bg-green-100 text-green-800' : 
                              log.status === 'Failed' ? 'bg-red-100 text-red-800' : 
                              'bg-yellow-100 text-yellow-800'
                            }
                          >
                            {log.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 max-w-md truncate">
                          {log.message}
                        </td>
                        <td className="px-4 py-3 text-sm text-red-600">
                          {log.error || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {new Date(log.sentAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

    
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
