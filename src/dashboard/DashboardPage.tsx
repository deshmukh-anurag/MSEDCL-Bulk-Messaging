import { useState, useEffect } from 'react';
import { useAuth } from 'wasp/client/auth';
import { logout } from 'wasp/client/auth';
import { useQuery } from 'wasp/client/operations';
import { sendBulkMessages, createTemplate, logoutWhatsApp, getPairingCode } from 'wasp/client/operations';
import { getWhatsAppStatus, getTemplates, getCampaignStats, getIsAdmin, getCampaigns, getMessageLogs } from 'wasp/client/operations';
import Papa from 'papaparse';
import QRCode from 'qrcode';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function DashboardPage() {
  const { data: user } = useAuth();
  const { data: isAdmin } = useQuery(getIsAdmin);

  // Check if user is approved - redirect to pending approval page if not
  useEffect(() => {
    if (user && user.isApproved === false) {
      window.location.href = '/pending-approval';
    }
  }, [user]);

  // WhatsApp Connection State
  const [isWhatsAppConnected, setIsWhatsAppConnected] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  // Phone Pairing State
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [loadingCode, setLoadingCode] = useState(false);
  const [justConnected, setJustConnected] = useState(false);

  // Template State
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [templatePreview, setTemplatePreview] = useState('');
  const [templates, setTemplates] = useState<any[]>([]);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    content: ''
  });

  // CSV State
  const [csvData, setCsvData] = useState<any[]>([]);
  const [csvFileName, setCsvFileName] = useState('');

  // Campaign State
  const [campaignName, setCampaignName] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendingProgress, setSendingProgress] = useState({ sent: 0, total: 0 });

  // Campaign Viewer State
  const [expandedCampaignId, setExpandedCampaignId] = useState<number | null>(null);
  const [selectedCampaignLogs, setSelectedCampaignLogs] = useState<any[]>([]);
  const [campaignJustCompleted, setCampaignJustCompleted] = useState(false);

  const handleLogout = async () => {
    await logout();
  };

  const handleWhatsAppLogout = async () => {
    if (!confirm('Are you sure you want to disconnect WhatsApp? You will need to scan the QR code again.')) {
      return;
    }

    // Immediately reset UI states
    setIsWhatsAppConnected(false);
    setIsWhatsAppConnected(false);
    setPairingCode(null);
    setIsInitializing(true);

    try {
      await logoutWhatsApp({});
      alert('WhatsApp session cleared. A new QR code will appear shortly.');
    } catch (error: any) {
      alert('Error: ' + error.message);
      // Refresh to get accurate state
      window.location.reload();
    }
  };

  // Simulate WhatsApp status polling (replace with actual API call)
  const { data: statusData, refetch: refetchStatus } = useQuery(getWhatsAppStatus, {}, { refetchInterval: 3000 });

  // Fetch templates from database
  const { data: templatesData } = useQuery(getTemplates);

  // Fetch campaigns
  const { data: campaignsData, refetch: refetchCampaigns } = useQuery(getCampaigns);

  useEffect(() => {
    if (templatesData) {
      setTemplates(templatesData);
      console.log('✅ Templates loaded:', templatesData);
    }
  }, [templatesData]);

  // Auto-refetch campaigns when campaign completes
  useEffect(() => {
    if (campaignJustCompleted) {
      console.log('✅ Campaign completed, refreshing campaign list...');
      refetchCampaigns();
      setCampaignJustCompleted(false);
    }
  }, [campaignJustCompleted, refetchCampaigns]);

  useEffect(() => {
    if (statusData) {
      const wasConnecting = pairingCode !== null;
      const nowConnected = statusData.isReady;
      
      setIsWhatsAppConnected(nowConnected);
      setIsWhatsAppConnected(nowConnected);
      
      // If backend has a pairing code and we don't, set it (page refresh scenario)
      if (statusData.pairingCode && !pairingCode && !nowConnected) {
        setPairingCode(statusData.pairingCode);
      }
      
      if (nowConnected) {
        if (wasConnecting) {
          // Just successfully connected via pairing code
          setJustConnected(true);
          setTimeout(() => setJustConnected(false), 5000); // Clear after 5 seconds
        }
        setPairingCode(null); // Clear code if connected
      }
      setIsInitializing(statusData.isInitializing || false);
    }
  }, [statusData]);

  // Convert QR string to data URL when it changes
  const handleGetCode = async () => {
    if (!phoneNumber) return alert("Enter phone number first");

    // Basic validation
    if (phoneNumber.length < 10) return alert("Please enter a valid phone number with country code (e.g., 919876543210)");

    setLoadingCode(true);
    try {
      const result = await getPairingCode({ phoneNumber });
      setPairingCode(result.code);
    } catch (err: any) {
      alert("Error: " + err.message);
    }
    setLoadingCode(false);
  };

  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const templateId = e.target.value;
    setSelectedTemplate(templateId);

    // Find template from database
    const template = templates.find((t: any) => t.id === parseInt(templateId));
    if (template) {
      setTemplatePreview(template.content);
    } else {
      setTemplatePreview('');
    }
  };

  const handleCreateTestTemplate = async () => {
    if (!user) return;

    try {
      await createTemplate({
        name: 'Billing Reminder',
        content: 'Hello {{name}}, your bill of Rs.{{amount}} is due on {{dueDate}}. Please pay via our portal. Thank you!',
        variables: ['name', 'amount', 'dueDate']
      });
      alert('✅ Test template created! Refresh to see it in the dropdown.');
      window.location.reload();
    } catch (error: any) {
      alert('Error creating template: ' + error.message);
    }
  };

  const handleCreateCustomTemplate = async () => {
    if (!user) return;

    if (!newTemplate.name.trim()) {
      alert('Please enter a template name');
      return;
    }

    if (!newTemplate.content.trim()) {
      alert('Please enter template content');
      return;
    }

    // Extract variables from template content (e.g., {{name}}, {{amount}})
    const variableMatches = newTemplate.content.match(/\{\{(\w+)\}\}/g);
    const variables = variableMatches
      ? [...new Set(variableMatches.map(v => v.replace(/\{\{|\}\}/g, '')))]
      : [];

    if (variables.length === 0) {
      if (!confirm('No variables found in template (e.g., {{name}}). Create anyway?')) {
        return;
      }
    }

    try {
      await createTemplate({
        name: newTemplate.name,
        content: newTemplate.content,
        variables: variables
      });

      alert(`✅ Template "${newTemplate.name}" created successfully!${variables.length > 0 ? `\n\nVariables detected: ${variables.join(', ')}` : ''}`);

      // Reset form
      setNewTemplate({ name: '', content: '' });
      setShowTemplateForm(false);

      // Reload to fetch new template
      window.location.reload();
    } catch (error: any) {
      alert('Error creating template: ' + error.message);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFileName(file.name);

    // Real CSV parsing with PapaParse
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: any) => {
        console.log('✅ CSV parsed:', results.data);
        setCsvData(results.data);
      },
      error: (error: any) => {
        console.error('❌ CSV parsing error:', error);
        alert('Error parsing CSV: ' + error.message);
      }
    });
  };

  const handleClearCsv = () => {
    setCsvData([]);
    setCsvFileName('');
    // Reset file input
    const fileInput = document.getElementById('csvFileInput') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const handleStartSending = async () => {
    if (!campaignName.trim()) {
      alert('Please enter a campaign name');
      return;
    }

    if (csvData.length === 0) {
      alert('Please upload a CSV file');
      return;
    }

    if (!selectedTemplate) {
      alert('Please select a template');
      return;
    }

    const confirmed = confirm(`Are you sure you want to send messages to ${csvData.length} recipients?\n\n⚠️ Keep this tab open during sending!`);
    if (!confirmed) return;

    setIsSending(true);
    setSendingProgress({ sent: 0, total: csvData.length });

    // Simulate progress updates every 8 seconds (average time per message)
    const progressInterval = setInterval(() => {
      setSendingProgress((prev) => {
        if (prev.sent < prev.total - 1) {
          return { ...prev, sent: prev.sent + 1 };
        }
        return prev;
      });
    }, 8000); // Update every 8 seconds

    try {
      console.log('🚀 Starting bulk message campaign...');
      const result: any = await sendBulkMessages({
        csvRows: csvData,
        templateId: parseInt(selectedTemplate), // Convert string to integer
        campaignName
      });

      // Clear interval and set final progress
      clearInterval(progressInterval);
      setSendingProgress({ sent: csvData.length, total: csvData.length });

      console.log('✅ Campaign completed:', result);
      alert(`Campaign completed!\n\nSent: ${result.sentCount}\nFailed: ${result.failedCount}\nSkipped: ${result.skippedCount}\nTotal: ${result.total}`);

      // Reset all states after successful campaign
      setCampaignName('');
      setCsvData([]);
      setCsvFileName('');
      setSelectedTemplate('');
      setTemplatePreview('');

      // Trigger campaign list refresh via useEffect
      setCampaignJustCompleted(true);
    } catch (err: any) {
      clearInterval(progressInterval);
      console.error('❌ Campaign error:', err);
      alert('Error: ' + err.message);
    } finally {
      setIsSending(false);
      setSendingProgress({ sent: 0, total: 0 });
    }
  };

  const handleToggleCampaign = async (campaignId: number) => {
    if (expandedCampaignId === campaignId) {
      // Collapse if already expanded
      setExpandedCampaignId(null);
      setSelectedCampaignLogs([]);
    } else {
      // Expand and fetch message logs
      setExpandedCampaignId(campaignId);
      try {
        const logs = await getMessageLogs({ campaignId });
        setSelectedCampaignLogs(logs);
      } catch (error: any) {
        console.error('Error fetching message logs:', error);
        alert('Error loading message logs: ' + error.message);
        setSelectedCampaignLogs([]);
      }
    }
  };

  const estimatedTime = csvData.length > 0
    ? ((csvData.length * 10) / 60).toFixed(1) // Assuming 10 seconds average per message
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Bulk Messaging System</h1>
            <p className="text-sm text-gray-600">
              Welcome back{user?.email ? `, ${user.email}` : ''}!
              {isAdmin && <span className="ml-2 text-purple-600 font-semibold">👨‍💼 Admin</span>}
            </p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Button variant="outline" onClick={() => window.location.href = '/admin'}>
                Admin Panel
              </Button>
            )}
            <Button variant="danger" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Section 1: WhatsApp Connection Status */}
        <Card className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">📱</span>
            <h2 className="text-xl font-bold text-gray-900">1. WhatsApp Connection Status</h2>
          </div>

          {isWhatsAppConnected ? (
            <div className="space-y-3">
              {justConnected && (
                <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg animate-pulse">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="flex-1">
                    <p className="font-bold text-green-900 text-lg">🎉 Successfully Connected!</p>
                    <p className="text-sm text-green-700">Your WhatsApp is now linked and ready to send messages</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="font-bold text-green-900">✅ Phone Connected</p>
                  <p className="text-sm text-green-700">WhatsApp is ready to send messages</p>
                </div>
                <Button variant="danger" onClick={handleWhatsAppLogout} size="sm">
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Show initialization status if initializing and no pairing code yet */}
              {isInitializing && !pairingCode && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <svg className="animate-spin w-6 h-6 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <div>
                      <p className="font-bold text-blue-900">🔄 Initializing...</p>
                      <p className="text-sm text-blue-700">Setting up WhatsApp client, please wait...</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Always show pairing code UI when not connected */}
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center gap-3 mb-4">
                  <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div>
                    <p className="font-bold text-gray-900">Link with Phone Number</p>
                    <p className="text-sm text-gray-600">Enter your phone number to get a pairing code</p>
                  </div>
                </div>

                {!pairingCode ? (
                // STEP 1: Input Phone Number
                <div className="flex gap-2 items-end">
                  <div className="flex-1 max-w-xs">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number (with Country Code)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 919876543210"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                    />
                    <p className="text-xs text-gray-500 mt-1">Do not include '+' symbol</p>
                  </div>
                  <Button
                    onClick={handleGetCode}
                    disabled={loadingCode}
                    className="mb-0.5"
                  >
                    {loadingCode ? "Generating..." : "Get Pairing Code"}
                  </Button>
                </div>
              ) : (
                // STEP 2: Show the Code
                <div className="bg-yellow-50 p-6 border border-yellow-200 rounded-lg text-center">
                  <p className="text-lg font-bold text-gray-900 mb-4">Your Pairing Code:</p>

                  <div className="text-4xl font-mono tracking-widest bg-white p-6 inline-block border-2 border-dashed border-gray-300 rounded-xl mb-6 shadow-sm">
                    {pairingCode}
                  </div>

                  <div className="text-sm text-gray-700 space-y-2 max-w-md mx-auto text-left bg-white p-4 rounded border border-gray-100">
                    <p className="font-semibold mb-2">Instructions:</p>
                    <p>1. Open WhatsApp on your phone.</p>
                    <p>2. Go to <b>Settings &gt; Linked Devices &gt; Link a Device</b>.</p>
                    <p>3. Tap <b>"Link with phone number instead"</b> (at the bottom).</p>
                    <p>4. Type the code shown above.</p>
                  </div>

                  {/* Waiting for connection indicator */}
                  <div className="mt-6 flex items-center justify-center gap-2 text-blue-600">
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-sm font-medium">Waiting for you to enter the code on your phone...</span>
                  </div>

                  <button
                    onClick={() => setPairingCode(null)}
                    className="mt-6 text-sm text-blue-600 hover:text-blue-800 underline"
                  >
                    Try a different number
                  </button>
                </div>
              )}
              </div>
            </div>
          )}
        </Card>

        {/* Section 2: Select Template */}
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">📝</span>
              <h2 className="text-xl font-bold text-gray-900">2. Select or Create Template</h2>
            </div>
            <div className="flex gap-2">
              {templates.length === 0 && (
                <Button onClick={handleCreateTestTemplate} size="sm" variant="outline">
                  + Test Template
                </Button>
              )}
              <Button onClick={() => setShowTemplateForm(!showTemplateForm)} size="sm">
                {showTemplateForm ? '✕ Cancel' : '+ New Template'}
              </Button>
            </div>
          </div>

          {/* Template Creation Form */}
          {showTemplateForm && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-4">
              <h3 className="font-semibold text-blue-900">Create New Template</h3>

              <div>
                <label htmlFor="templateName" className="block text-sm font-medium text-gray-700 mb-2">
                  Template Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="templateName"
                  type="text"
                  value={newTemplate.name}
                  onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                  placeholder="e.g., Monthly Bill Reminder"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="templateContent" className="block text-sm font-medium text-gray-700 mb-2">
                  Message Template <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="templateContent"
                  value={newTemplate.content}
                  onChange={(e) => setNewTemplate({ ...newTemplate, content: e.target.value })}
                  placeholder="Hello {{name}}, your bill of Rs.{{amount}} is due on {{dueDate}}. Please pay via our portal."
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-2 text-xs text-gray-600">
                  💡 Use <code className="px-1 py-0.5 bg-gray-200 rounded">{'{{variableName}}'}</code> for dynamic content.
                  Example: <code className="px-1 py-0.5 bg-gray-200 rounded">{'{{name}}'}</code>, <code className="px-1 py-0.5 bg-gray-200 rounded">{'{{amount}}'}</code>
                </p>
              </div>

              {newTemplate.content && (
                <div className="p-3 bg-white border border-gray-200 rounded-lg">
                  <p className="text-xs font-medium text-gray-600 mb-2">Preview:</p>
                  <p className="text-sm text-gray-800 whitespace-pre-wrap">{newTemplate.content}</p>
                  {newTemplate.content.match(/\{\{(\w+)\}\}/g) && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[...new Set(newTemplate.content.match(/\{\{(\w+)\}\}/g))].map((variable, idx) => (
                        <Badge key={idx} variant="secondary">
                          {variable}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <Button onClick={handleCreateCustomTemplate} size="sm">
                  ✓ Create Template
                </Button>
                <Button onClick={() => setShowTemplateForm(false)} size="sm" variant="outline">
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="template" className="block text-sm font-medium text-gray-700 mb-2">
                Choose Template
              </label>
              <select
                id="template"
                value={selectedTemplate}
                onChange={handleTemplateChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">Select a template...</option>
                {templates.map((template: any) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </div>

            {templatePreview && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message Preview
                </label>
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-gray-800 whitespace-pre-wrap">{templatePreview}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {templatePreview.match(/\{\{(\w+)\}\}/g)?.map((variable, idx) => (
                      <Badge key={idx} variant="secondary">
                        {variable}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Section 3: Upload CSV */}
        <Card className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">📊</span>
            <h2 className="text-xl font-bold text-gray-900">3. Upload CSV Data</h2>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-3">
                Required columns must match your template variables. Common columns: <code className="px-2 py-1 bg-gray-100 rounded text-sm">phone</code>{' '}
                <code className="px-2 py-1 bg-gray-100 rounded text-sm">name</code>{' '}
                <code className="px-2 py-1 bg-gray-100 rounded text-sm">amount</code>{' '}
                <code className="px-2 py-1 bg-gray-100 rounded text-sm">date</code>
              </p>

              {!csvFileName ? (
                <label className="block">
                  <input
                    id="csvFileInput"
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="block w-full text-sm text-gray-500
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-lg file:border-0
                      file:text-sm file:font-semibold
                      file:bg-purple-50 file:text-purple-700
                      hover:file:bg-purple-100
                      cursor-pointer"
                  />
                </label>
              ) : (
                <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-green-900">{csvFileName}</p>
                    <p className="text-xs text-green-700">{csvData.length} contacts loaded</p>
                  </div>
                  <div className="flex gap-2">
                    <label htmlFor="csvFileInputChange" className="cursor-pointer">
                      <span className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                        Change File
                      </span>
                      <input
                        id="csvFileInputChange"
                        type="file"
                        accept=".csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <Button size="sm" variant="danger" onClick={handleClearCsv}>
                      Remove
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {csvData.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Preview (first 3 rows):</p>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        {Object.keys(csvData[0]).map((header, idx) => (
                          <th key={idx} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {csvData.slice(0, 3).map((row, idx) => (
                        <tr key={idx}>
                          {Object.values(row).map((value: any, cellIdx) => (
                            <td key={cellIdx} className="px-4 py-2 text-sm text-gray-900">
                              {value}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Section 4: Launch Campaign */}
        <Card className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">🚀</span>
            <h2 className="text-xl font-bold text-gray-900">4. Launch Campaign</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="campaignName" className="block text-sm font-medium text-gray-700 mb-2">
                Campaign Name
              </label>
              <input
                id="campaignName"
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g., October Billing Reminders"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {csvData.length > 0 && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-900">
                  <strong>Estimated Time:</strong> ~{estimatedTime} hours (5-15s delay per message)
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  ⚠️ Keep this tab open during the entire sending process
                </p>
              </div>
            )}

            <Button
              onClick={handleStartSending}
              disabled={!isWhatsAppConnected || !selectedTemplate || csvData.length === 0 || isSending}
              size="lg"
              className="w-full"
            >
              {isSending ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending... ({sendingProgress.sent}/{sendingProgress.total})
                </>
              ) : (
                '🚀 Start Sending Campaign'
              )}
            </Button>

            {isSending && (
              <div className="space-y-2">
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div
                    className="bg-purple-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${(sendingProgress.sent / sendingProgress.total) * 100}%` }}
                  ></div>
                </div>
                <p className="text-sm text-center text-gray-600">
                  {sendingProgress.sent} of {sendingProgress.total} messages sent ({((sendingProgress.sent / sendingProgress.total) * 100).toFixed(1)}%)
                </p>
              </div>
            )}
          </div>
        </Card>

        {/* Recent Activity */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">📊</span>
            <h2 className="text-xl font-bold text-gray-900">Recent Campaigns</h2>
            {campaignsData && campaignsData.length > 5 && (
              <span className="text-sm text-gray-500">(Showing latest 5 of {campaignsData.length})</span>
            )}
          </div>

          {!campaignsData || campaignsData.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <p className="text-gray-500 mb-2">No campaigns yet</p>
              <p className="text-sm text-gray-400">Create your first campaign to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {campaignsData.slice(0, 5).map((campaign: any) => {
                const messages = campaign.messages || [];
                const sent = messages.filter((m: any) => m.status === 'Sent').length;
                const failed = messages.filter((m: any) => m.status === 'Failed').length;
                const skipped = messages.filter((m: any) => m.status === 'Skipped').length;
                const total = messages.length;
                const successRate = total > 0 ? ((sent / total) * 100).toFixed(1) : '0';
                const isExpanded = expandedCampaignId === campaign.id;

                return (
                  <div key={campaign.id} className="border border-gray-200 rounded-lg overflow-hidden">
                    {/* Campaign Header */}
                    <div
                      className="p-4 bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => handleToggleCampaign(campaign.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-gray-900">{campaign.name}</h3>
                            <Badge variant={campaign.status === 'Completed' ? 'success' : campaign.status === 'Running' ? 'warning' : 'default'}>
                              {campaign.status}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                            <span>📝 Template: {campaign.template?.name || 'N/A'}</span>
                            <span>📅 {new Date(campaign.createdAt).toLocaleDateString()}</span>
                            <span>📧 Total: {total}</span>
                            <span className="text-green-600">✅ Sent: {sent}</span>
                            <span className="text-red-600">❌ Failed: {failed}</span>
                            <span className="text-yellow-600">⏭️ Skipped: {skipped}</span>
                            <span className="font-medium">Success: {successRate}%</span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <svg
                            className={`w-6 h-6 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Message Logs */}
                    {isExpanded && (
                      <div className="border-t border-gray-200 bg-gray-50">
                        <div className="p-4">
                          <h4 className="font-semibold text-gray-900 mb-3">Message Logs ({selectedCampaignLogs.length})</h4>

                          {selectedCampaignLogs.length === 0 ? (
                            <p className="text-gray-500 text-sm text-center py-4">No message logs found</p>
                          ) : (
                            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead className="bg-gray-100 border-b border-gray-200">
                                    <tr>
                                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Phone</th>
                                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Message</th>
                                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Time</th>
                                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Error</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-200">
                                    {selectedCampaignLogs.map((log: any, index: number) => (
                                      <tr key={index} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 font-mono text-xs">{log.phone}</td>
                                        <td className="px-4 py-3">
                                          <Badge
                                            variant={
                                              log.status === 'Sent' ? 'success' :
                                                log.status === 'Failed' ? 'danger' :
                                                  'warning'
                                            }
                                          >
                                            {log.status}
                                          </Badge>
                                        </td>
                                        <td className="px-4 py-3 max-w-xs truncate text-gray-600" title={log.message}>
                                          {log.message}
                                        </td>
                                        <td className="px-4 py-3 text-gray-500 text-xs">
                                          {new Date(log.sentAt).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3 text-red-600 text-xs max-w-xs truncate" title={log.error || ''}>
                                          {log.error || '-'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}

export default DashboardPage;
