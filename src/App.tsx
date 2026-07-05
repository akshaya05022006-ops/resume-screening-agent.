import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  User, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Upload, 
  Send, 
  Sparkles, 
  Plus, 
  Search, 
  ChevronRight, 
  Mail, 
  Phone, 
  FileCheck, 
  BookOpen, 
  Award, 
  MessageSquare, 
  Trash2, 
  HelpCircle,
  TrendingUp,
  Clock,
  Zap,
  Check,
  Copy,
  Edit2
} from 'lucide-react';
import { SAMPLE_JOBS, SAMPLE_CANDIDATES } from './data/samples';
import { JobRequirement, CandidateResume, ScreeningResult, ChatMessage } from './types';

export default function App() {
  // State for Job Requirements
  const [jobs, setJobs] = useState<JobRequirement[]>(SAMPLE_JOBS);
  const [activeJobId, setActiveJobId] = useState<string>(SAMPLE_JOBS[0].id);
  const [isEditingJob, setIsEditingJob] = useState(false);
  const [customJob, setCustomJob] = useState<JobRequirement>({
    id: 'custom-job',
    title: 'Custom Job Opening',
    department: 'Engineering',
    description: 'We are seeking a talented professional to join our fast-growing team.',
    mustHaveSkills: ['React', 'TypeScript', 'Tailwind CSS'],
    niceToHaveSkills: ['Node.js', 'Next.js'],
    minExperience: 3,
    education: "Bachelor's Degree"
  });

  // State for Candidates and Results
  const [candidates, setCandidates] = useState<CandidateResume[]>(SAMPLE_CANDIDATES);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(SAMPLE_CANDIDATES[0].id);
  const [results, setResults] = useState<Record<string, ScreeningResult>>({});
  const [isScreening, setIsScreening] = useState<string | null>(null); // Candidate ID being screened
  const [screenError, setScreenError] = useState<string | null>(null);

  // State for Adding Candidate
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCandidate, setNewCandidate] = useState({
    name: '',
    email: '',
    phone: '',
    textContent: '',
    fileName: ''
  });

  // State for Chat with Screening Agent
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'agent',
      text: "Hello! I am your AI Resume Screening Agent. I can help you analyze candidate matching scores, compare profiles, write highly customized email templates, or answer questions about your candidate pipeline. Try asking: 'Who is the strongest candidate for this role?'",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Search Filter
  const [searchQuery, setSearchQuery] = useState('');

  // Notifications
  const [copiedTextId, setCopiedTextId] = useState<string | null>(null);

  // Active Job helper
  const activeJob = jobs.find(j => j.id === activeJobId) || customJob;

  // Copy helper
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTextId(id);
    setTimeout(() => setCopiedTextId(null), 2000);
  };

  // Screen candidate via Express Backend
  const handleScreenCandidate = async (candidateId: string) => {
    const candidate = candidates.find(c => c.id === candidateId);
    if (!candidate) return;

    setIsScreening(candidateId);
    setScreenError(null);

    // Update status to screening
    setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: 'screening' } : c));

    try {
      const response = await fetch('/api/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job: activeJob,
          candidate: candidate
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${response.status}`);
      }

      const result: ScreeningResult = await response.json();
      
      // Update result state
      setResults(prev => ({
        ...prev,
        [candidateId]: {
          ...result,
          candidateId,
          jobId: activeJobId,
          screenedAt: new Date().toISOString()
        }
      }));

      // Update candidate status to screened
      setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: 'screened' } : c));
    } catch (err: any) {
      console.error('Screening failed:', err);
      setScreenError(err.message || 'An error occurred during screening');
      // Revert status
      setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, status: 'failed' } : c));
    } finally {
      setIsScreening(null);
    }
  };

  // Trigger screening for all unscreened candidates
  const handleScreenAll = async () => {
    const unscreened = candidates.filter(c => c.status === 'unscreened' || c.status === 'failed');
    for (const cand of unscreened) {
      await handleScreenCandidate(cand.id);
    }
  };

  // Add Candidate
  const handleAddCandidateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCandidate.name || !newCandidate.email || !newCandidate.textContent) {
      alert("Please fill out name, email, and resume content.");
      return;
    }

    const created: CandidateResume = {
      id: `candidate-${Date.now()}`,
      name: newCandidate.name,
      email: newCandidate.email,
      phone: newCandidate.phone || 'N/A',
      textContent: newCandidate.textContent,
      fileName: newCandidate.fileName || 'Pasted_Resume.txt',
      status: 'unscreened',
      uploadedAt: new Date().toISOString()
    };

    setCandidates(prev => [created, ...prev]);
    setSelectedCandidateId(created.id);
    setShowAddModal(false);
    setNewCandidate({ name: '', email: '', phone: '', textContent: '', fileName: '' });
  };

  // File Upload parser (TXT, Markdown, CSV, JSON or copy-paste text fallback)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      // Auto-extract simple candidate name & email if possible as placeholders
      let guessedName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
      let guessedEmail = '';
      
      const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (emailMatch) guessedEmail = emailMatch[0];

      setNewCandidate(prev => ({
        ...prev,
        textContent: text,
        fileName: file.name,
        name: prev.name || guessedName,
        email: prev.email || guessedEmail
      }));
    };
    reader.readAsText(file);
  };

  // Delete Candidate
  const handleDeleteCandidate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to remove this candidate?")) {
      setCandidates(prev => prev.filter(c => c.id !== id));
      if (selectedCandidateId === id) {
        const remaining = candidates.filter(c => c.id !== id);
        if (remaining.length > 0) {
          setSelectedCandidateId(remaining[0].id);
        }
      }
    }
  };

  // Chat Submission
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const activeResultsList = Object.values(results);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...chatMessages, userMsg],
          candidates: candidates,
          results: activeResultsList,
          job: activeJob
        })
      });

      if (!response.ok) {
        throw new Error("Failed to receive agent response.");
      }

      const data = await response.json();
      const agentMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'agent',
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, agentMsg]);
    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        sender: 'agent',
        text: "I experienced an issue communicating with the backend services. Please ensure your GEMINI_API_KEY is configured correctly.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Suggesting a prompt in chat
  const handleQuickPrompt = (prompt: string) => {
    setChatInput(prompt);
  };

  // Helper styles for recommendations
  const getActionStyles = (action?: string) => {
    switch (action) {
      case 'shortlist':
        return { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', badge: 'bg-emerald-600 text-white', label: 'Highly Shortlisted' };
      case 'interview':
        return { bg: 'bg-blue-50 border-blue-200 text-blue-700', badge: 'bg-blue-600 text-white', label: 'Recommend Interview' };
      case 'phone_screen':
        return { bg: 'bg-amber-50 border-amber-200 text-amber-700', badge: 'bg-amber-500 text-white', label: 'Phone Screen Gap check' };
      case 'reject':
        return { bg: 'bg-rose-50 border-rose-200 text-rose-700', badge: 'bg-rose-600 text-white', label: 'Unsuitable Match' };
      default:
        return { bg: 'bg-slate-50 border-slate-200 text-slate-700', badge: 'bg-slate-500 text-white', label: 'Awaiting Screening' };
    }
  };

  const selectedCandidate = candidates.find(c => c.id === selectedCandidateId);
  const selectedResult = selectedCandidate ? results[selectedCandidate.id] : null;

  // Filter candidates list
  const filteredCandidates = candidates.filter(c => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = c.name.toLowerCase().includes(searchLower) || 
                          c.email.toLowerCase().includes(searchLower) ||
                          (c.fileName && c.fileName.toLowerCase().includes(searchLower));
    return matchesSearch;
  });

  // Score statistics calculations
  const totalAnalyzed = Object.keys(results).length;
  const averageScore = totalAnalyzed > 0 
    ? Math.round((Object.values(results) as ScreeningResult[]).reduce((acc, r) => acc + r.overallScore, 0) / totalAnalyzed)
    : 0;
  const shortlistCount = (Object.values(results) as ScreeningResult[]).filter(r => r.recommendedAction === 'shortlist' || r.recommendedAction === 'interview').length;

  return (
    <div className="w-full h-screen flex flex-col bg-slate-50 text-slate-900 font-sans overflow-hidden">
      
      {/* HEADER */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-slate-900 rounded-xl flex items-center justify-center text-white font-bold tracking-wider shadow-sm">
            <Sparkles className="w-5 h-5 text-blue-400 fill-blue-400" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-800 flex items-center gap-2">
              TalentLens AI <span className="text-xs font-normal text-slate-400">| Resume Screener</span>
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">Autonomous Screening Agent</p>
          </div>
          <span className="ml-4 px-2.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] uppercase tracking-wider font-bold rounded-full border border-blue-100 flex items-center gap-1.5 animate-pulse">
            <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
            Agent Active
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-500 uppercase tracking-wider mr-4">
            <span className="text-slate-800 border-b-2 border-slate-900 pb-5 pt-5 cursor-pointer">Pipeline Screening</span>
            <span className="hover:text-slate-800 transition-colors cursor-pointer" onClick={() => handleQuickPrompt("Show summary of all candidates")}>Batch Analytics</span>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-all shadow-sm flex items-center gap-1.5 hover:shadow cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Resume
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* SIDEBAR: ACTIVE JOB DETAILS & CONTROLS */}
        <aside className="w-80 bg-white border-r border-slate-200 p-6 flex flex-col gap-5 shrink-0 overflow-y-auto">
          
          {/* Section: Job selector */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Target Job Description</h2>
              <button 
                onClick={() => setIsEditingJob(!isEditingJob)}
                className="text-[10px] text-blue-600 font-semibold hover:underline flex items-center gap-0.5"
              >
                <Edit2 className="w-2.5 h-2.5" /> {isEditingJob ? 'Cancel' : 'Customize'}
              </button>
            </div>

            {!isEditingJob ? (
              <div className="flex flex-col gap-1.5">
                <select
                  value={activeJobId}
                  onChange={(e) => {
                    setActiveJobId(e.target.value);
                    if (e.target.value === 'custom-job') {
                      setJobs(prev => prev.some(j => j.id === 'custom-job') ? prev : [...prev, customJob]);
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-slate-400 text-slate-700"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>{j.title}</option>
                  ))}
                  <option value="custom-job">✏️ New Custom Opening...</option>
                </select>
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                  <p className="font-bold text-xs text-slate-800">{activeJob.title}</p>
                  <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{activeJob.department}</p>
                  <p className="text-[11px] text-slate-600 mt-2 line-clamp-3 leading-relaxed font-light">{activeJob.description}</p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-blue-50/50 border border-blue-100 rounded-xl flex flex-col gap-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Job Title</label>
                  <input
                    type="text"
                    value={customJob.title}
                    onChange={(e) => setCustomJob({ ...customJob, title: e.target.value })}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                    placeholder="e.g. Senior Frontend Engineer"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Department</label>
                  <input
                    type="text"
                    value={customJob.department}
                    onChange={(e) => setCustomJob({ ...customJob, department: e.target.value })}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                    placeholder="e.g. Engineering"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Experience Required (Years)</label>
                  <input
                    type="number"
                    value={customJob.minExperience}
                    onChange={(e) => setCustomJob({ ...customJob, minExperience: parseInt(e.target.value) || 0 })}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Must-Have Skills (comma split)</label>
                  <input
                    type="text"
                    value={customJob.mustHaveSkills.join(', ')}
                    onChange={(e) => setCustomJob({ ...customJob, mustHaveSkills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                    placeholder="e.g. React, TypeScript, Node.js"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Nice-To-Have Skills (comma split)</label>
                  <input
                    type="text"
                    value={customJob.niceToHaveSkills.join(', ')}
                    onChange={(e) => setCustomJob({ ...customJob, niceToHaveSkills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                    placeholder="e.g. AWS, Docker"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const exists = jobs.some(j => j.id === 'custom-job');
                    if (exists) {
                      setJobs(prev => prev.map(j => j.id === 'custom-job' ? customJob : j));
                    } else {
                      setJobs(prev => [...prev, customJob]);
                    }
                    setActiveJobId('custom-job');
                    setIsEditingJob(false);
                  }}
                  className="w-full py-1.5 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700"
                >
                  Save Custom Job
                </button>
              </div>
            )}
          </div>

          {/* Section: Mandatory/Nice-To-Have Skills criteria check list */}
          <div className="flex flex-col gap-3">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mandatory Filters ({activeJob.mustHaveSkills.length})</h2>
            <div className="flex flex-wrap gap-1.5">
              {activeJob.mustHaveSkills.map((skill, index) => (
                <span 
                  key={index} 
                  className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[11px] font-medium rounded border border-blue-100"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Preferred Qualifications</h2>
            <div className="flex flex-wrap gap-1.5">
              {activeJob.niceToHaveSkills.map((skill, index) => (
                <span 
                  key={index} 
                  className="px-2 py-0.5 bg-slate-50 text-slate-600 text-[11px] font-medium rounded border border-slate-100"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Min Experience Constraint</h2>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-600">Threshold Limit</span>
              <span className="text-slate-900 font-bold">{activeJob.minExperience} Years</span>
            </div>
            <div className="w-full bg-slate-100 h-1 rounded-full relative overflow-hidden">
              <div 
                className="absolute left-0 top-0 h-1 bg-slate-800 rounded-full" 
                style={{ width: `${Math.min(activeJob.minExperience * 15, 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Action Footer for whole sidebar */}
          <div className="mt-auto pt-4 border-t border-slate-100 flex flex-col gap-2">
            <button 
              onClick={handleScreenAll}
              disabled={candidates.filter(c => c.status === 'unscreened').length === 0}
              className="w-full py-2.5 bg-slate-950 text-white rounded-xl text-xs font-bold hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-blue-400 fill-blue-400" /> Screen All Resumes
            </button>
            <p className="text-[10px] text-center text-slate-400 italic">
              AI analyzes each against must-have skills, experience, and education.
            </p>
          </div>
        </aside>

        {/* CANDIDATES LISTING SECTION (MIDDLE COLUMN) */}
        <section className="w-96 bg-slate-50 border-r border-slate-200 flex flex-col overflow-hidden shrink-0">
          
          {/* Header search controls */}
          <div className="p-4 bg-white border-b border-slate-200 flex flex-col gap-3 shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Candidates Pool</h2>
                <p className="text-[10px] text-slate-400 font-semibold">{filteredCandidates.length} Active Profiles</p>
              </div>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded">
                {totalAnalyzed} / {candidates.length} Screened
              </span>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search candidates, resumes, emails..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:border-slate-300 placeholder-slate-400"
              />
            </div>
          </div>

          {/* Candidates Pipeline List */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
            {filteredCandidates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 gap-3">
                <User className="w-10 h-10 stroke-1 text-slate-300" />
                <div>
                  <p className="text-xs font-bold">No candidates found</p>
                  <p className="text-[11px] mt-0.5">Try clear search or add custom resumes.</p>
                </div>
              </div>
            ) : (
              filteredCandidates.map((candidate) => {
                const result = results[candidate.id];
                const isSelected = selectedCandidateId === candidate.id;
                const statusStyles = getActionStyles(result?.recommendedAction);

                return (
                  <div
                    key={candidate.id}
                    onClick={() => {
                      setSelectedCandidateId(candidate.id);
                      setScreenError(null);
                    }}
                    className={`p-4 bg-white border rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 select-none group relative ${
                      isSelected 
                        ? 'border-slate-900 shadow-md ring-1 ring-slate-900/10 scale-[1.01]' 
                        : 'border-slate-200 hover:border-slate-400 hover:shadow-sm'
                    }`}
                  >
                    {/* Visual state indicator pill on left */}
                    {isSelected && (
                      <span className="absolute left-0 top-0 bottom-0 w-1 bg-slate-950 rounded-l-xl"></span>
                    )}

                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Avatar Initials Circle */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        result ? 'bg-slate-100 text-slate-700' : 'bg-blue-50 text-blue-700'
                      }`}>
                        {candidate.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-xs text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                            {candidate.name}
                          </h3>
                          {/* Recommends Badge */}
                          {result && (
                            <span className="px-1.5 py-0.2 bg-slate-100 text-slate-600 text-[9px] font-bold rounded uppercase tracking-wider shrink-0 scale-95 origin-left">
                              {result.recommendedAction.replace('_', ' ')}
                            </span>
                          )}
                        </div>

                        {/* Text status or company details */}
                        {result ? (
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                            Est. Experience: {result.experienceYears} Years XP
                          </p>
                        ) : (
                          <p className="text-[10px] text-slate-400 mt-0.5 truncate flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" /> Added recently
                          </p>
                        )}

                        <div className="flex items-center gap-2 mt-1.5">
                          {candidate.status === 'unscreened' && (
                            <span className="text-[9px] font-semibold text-slate-400 flex items-center gap-0.5 bg-slate-100 px-1.5 py-0.5 rounded">
                              ● Unscreened
                            </span>
                          )}
                          {candidate.status === 'screening' && (
                            <span className="text-[9px] font-semibold text-blue-600 flex items-center gap-1 bg-blue-50 px-1.5 py-0.5 rounded animate-pulse">
                              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>
                              Analyzing...
                            </span>
                          )}
                          {candidate.status === 'screened' && (
                            <span className="text-[9px] font-semibold text-green-700 flex items-center gap-0.5 bg-green-50 px-1.5 py-0.5 rounded">
                              ✓ Analyzed
                            </span>
                          )}
                          {candidate.status === 'failed' && (
                            <span className="text-[9px] font-semibold text-rose-600 flex items-center gap-0.5 bg-rose-50 px-1.5 py-0.5 rounded">
                              ⚠️ Failed
                            </span>
                          )}
                          <span className="text-[9px] text-slate-400 font-mono hidden group-hover:inline-block">
                            {candidate.fileName}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Score section or Run screening play button */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0 ml-2">
                      {result ? (
                        <div className="text-right">
                          <div className="text-base font-black text-slate-900">{result.overallScore}%</div>
                          <div className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Match Score</div>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleScreenCandidate(candidate.id);
                          }}
                          disabled={isScreening !== null}
                          className="p-1.5 bg-slate-100 text-slate-700 hover:bg-slate-900 hover:text-white rounded-lg transition-colors cursor-pointer"
                          title="Run Screening Evaluation"
                        >
                          <Zap className="w-4 h-4" />
                        </button>
                      )}

                      {/* Trash action button */}
                      <button 
                        onClick={(e) => handleDeleteCandidate(candidate.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 transition-opacity cursor-pointer mt-0.5"
                        title="Remove candidate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                  </div>
                );
              })
            )}
          </div>

          {/* Quick Stat Footer metrics */}
          <div className="p-4 bg-white border-t border-slate-200 shrink-0 grid grid-cols-3 gap-2">
            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg text-center">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Average Match</span>
              <span className="text-sm font-extrabold text-slate-800">{averageScore}%</span>
            </div>
            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg text-center">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Shortlists</span>
              <span className="text-sm font-extrabold text-slate-800">{shortlistCount}</span>
            </div>
            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg text-center">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Screened</span>
              <span className="text-sm font-extrabold text-slate-800">{totalAnalyzed} / {candidates.length}</span>
            </div>
          </div>
        </section>

        {/* DETAILED RESULTS AND COGNITIVE COMPASS (RIGHT DETAILED AREA) */}
        <section className="flex-1 flex flex-col bg-white overflow-hidden">
          
          {!selectedCandidate ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <Briefcase className="w-12 h-12 stroke-1 text-slate-300 mb-2" />
              <h3 className="font-bold text-sm">No candidate selected</h3>
              <p className="text-xs mt-0.5">Please add or select a candidate on the left to begin screening.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              
              {/* Dynamic Tabs / Area switcher: Analysis Report vs Raw Resume vs Contact Emails */}
              <div className="h-14 border-b border-slate-150 px-6 flex items-center justify-between bg-slate-50/50 shrink-0 select-none">
                <div className="flex gap-4">
                  <span className="text-xs font-bold text-slate-800 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-500 fill-blue-500" /> AI screening analysis
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-400 truncate max-w-44">
                    Candidate: <strong className="text-slate-700">{selectedCandidate.name}</strong>
                  </span>
                  
                  {/* Re-screening button */}
                  <button
                    onClick={() => handleScreenCandidate(selectedCandidate.id)}
                    disabled={isScreening !== null}
                    className="px-3 py-1.5 bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Zap className="w-3 h-3" /> Re-screen
                  </button>
                </div>
              </div>

              {/* Central Panel Layout: Splits into Left details and Right Chat Assistant */}
              <div className="flex-1 flex overflow-hidden">
                
                {/* Scrollable analysis or Resume display */}
                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
                  
                  {/* Display Error if screening crashed */}
                  {screenError && (
                    <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-700 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Screening evaluation failed</p>
                        <p className="mt-0.5 leading-relaxed">{screenError}</p>
                      </div>
                    </div>
                  )}

                  {/* If candidate is unscreened */}
                  {!selectedResult && selectedCandidate.status === 'unscreened' && (
                    <div className="p-8 border border-dashed border-slate-300 rounded-2xl bg-slate-50 text-center flex flex-col items-center justify-center gap-4 py-16">
                      <div className="w-12 h-12 bg-white rounded-full border border-slate-200 flex items-center justify-center shadow-sm">
                        <Sparkles className="w-6 h-6 text-slate-500" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-800">Unscreened Candidate</h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                          AI screening has not evaluated {selectedCandidate.name} yet. Run a prompt match review to estimate experience, skill coverage, strengths, weaknesses, and custom questions.
                        </p>
                      </div>
                      <button
                        onClick={() => handleScreenCandidate(selectedCandidate.id)}
                        disabled={isScreening !== null}
                        className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {isScreening === selectedCandidate.id ? (
                          <>
                            <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                            Analyzing Resume...
                          </>
                        ) : (
                          <>
                            <Zap className="w-3.5 h-3.5 text-blue-400 fill-blue-400" /> Run AI Screening Agent
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* If currently screening */}
                  {isScreening === selectedCandidate.id && (
                    <div className="p-8 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center gap-4 py-20 text-center">
                      <div className="relative">
                        <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center shadow-lg animate-bounce">
                          <Sparkles className="w-7 h-7 text-blue-400 fill-blue-400" />
                        </div>
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-blue-500 rounded-full animate-ping"></span>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-800">Processing with Gemini 3.5 Flash</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-xs">
                          Extracting experience history, mapping skills, scoring match fit, and formulating interview questions.
                        </p>
                      </div>
                      <div className="w-48 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-blue-600 h-1.5 rounded-full w-2/3 animate-[shimmer_1.5s_infinite] bg-[linear-gradient(90deg,transparent_25%,rgba(255,255,255,0.4)_50%,transparent_75%)] bg-[length:250px_100%]"></div>
                      </div>
                    </div>
                  )}

                  {/* SCREENING ANALYSIS RESULTS AVAILABLE */}
                  {selectedResult && (
                    <>
                      {/* Top Summary Banner card: Score, Recommendation, Experience Match */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Score Card */}
                        <div className="bg-slate-950 text-white p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden">
                          {/* Ambient backdrop */}
                          <div className="absolute right-0 bottom-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl"></div>

                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Match score</span>
                            <Award className="w-4 h-4 text-blue-400" />
                          </div>
                          <div className="my-3 flex items-baseline gap-1.5">
                            <span className="text-3xl font-black">{selectedResult.overallScore}%</span>
                            <span className="text-xs text-slate-400">weighted match</span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed font-light">
                            {selectedResult.overallScore >= 85 ? 'Exemplary compatibility across requirements.' : selectedResult.overallScore >= 70 ? 'Satisfactory matching across core profiles.' : 'Insufficient skills matched.'}
                          </p>
                        </div>

                        {/* Recommendation Badge Card */}
                        <div className={`p-5 rounded-2xl border flex flex-col justify-between ${getActionStyles(selectedResult.recommendedAction).bg}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold tracking-widest opacity-80">Agent Action</span>
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div className="my-3">
                            <span className="text-xl font-bold tracking-tight block capitalize">
                              {selectedResult.recommendedAction.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-[11px] opacity-90 leading-relaxed">
                            {selectedResult.explanation.substring(0, 80)}...
                          </p>
                        </div>

                        {/* Experience assessment card */}
                        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Experience Map</span>
                            <Clock className="w-4 h-4 text-slate-400" />
                          </div>
                          <div className="my-3 flex items-center justify-between">
                            <span className="text-xl font-bold text-slate-800">{selectedResult.experienceYears} Years</span>
                            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                              selectedResult.experienceMatch === 'exceeds' ? 'bg-green-100 text-green-700' :
                              selectedResult.experienceMatch === 'matches' ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'
                            }`}>
                              {selectedResult.experienceMatch}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed font-light">
                            Job asks for {activeJob.minExperience} years minimum. Education matches required levels: {selectedResult.educationMatch}.
                          </p>
                        </div>
                      </div>

                      {/* Professional summary description paragraph */}
                      <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <FileCheck className="w-3.5 h-3.5 text-blue-600" /> AI Agent Evaluation
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-light">
                          {selectedResult.explanation}
                        </p>
                      </div>

                      {/* Detail Mapping: Mandatory Skills Checklist */}
                      <div>
                        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Mandatory Skills Mapping ({activeJob.mustHaveSkills.length})</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {/* Matched list */}
                          {selectedResult.matchedMustHaveSkills.map((skill, index) => (
                            <div key={index} className="px-3.5 py-2.5 bg-green-50/60 border border-green-100 rounded-xl flex items-center justify-between">
                              <span className="text-xs font-semibold text-green-800">{skill}</span>
                              <span className="px-1.5 py-0.5 bg-green-600 text-white text-[9px] uppercase tracking-wider font-bold rounded flex items-center gap-0.5">
                                <Check className="w-2.5 h-2.5" /> Present
                              </span>
                            </div>
                          ))}
                          {/* Missing list */}
                          {selectedResult.missingMustHaveSkills.map((skill, index) => (
                            <div key={index} className="px-3.5 py-2.5 bg-rose-50/50 border border-rose-100 rounded-xl flex items-center justify-between">
                              <span className="text-xs font-semibold text-rose-800">{skill}</span>
                              <span className="px-1.5 py-0.5 bg-rose-600 text-white text-[9px] uppercase tracking-wider font-bold rounded flex items-center gap-0.5">
                                <XCircle className="w-2.5 h-2.5" /> Missing
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Preferred nice-to-have skills mapping */}
                      { (selectedResult.matchedNiceToHaveSkills.length > 0 || selectedResult.missingNiceToHaveSkills.length > 0) && (
                        <div>
                          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Preferred Qualifications Mapping</h4>
                          <div className="flex flex-wrap gap-2">
                            {selectedResult.matchedNiceToHaveSkills.map((skill, index) => (
                              <span key={index} className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> {skill} (Matched)
                              </span>
                            ))}
                            {selectedResult.missingNiceToHaveSkills.map((skill, index) => (
                              <span key={index} className="px-2.5 py-1 bg-slate-50 text-slate-400 text-xs font-light rounded-lg border border-slate-200 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-slate-300 rounded-full"></span> {skill} (Absent)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Strengths and Gaps */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Strengths */}
                        <div className="p-4 bg-emerald-50/20 border border-emerald-100 rounded-xl">
                          <h5 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-3 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-600"></span> Candidate Strengths
                          </h5>
                          <ul className="space-y-2">
                            {selectedResult.strengths.map((strength, idx) => (
                              <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2 font-light">
                                <span className="text-emerald-600 font-bold mt-0.5">•</span>
                                <span>{strength}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Gaps / Concerns */}
                        <div className="p-4 bg-amber-50/20 border border-amber-100 rounded-xl">
                          <h5 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-3 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-amber-500"></span> Identified Gaps
                          </h5>
                          <ul className="space-y-2">
                            {selectedResult.gaps.map((gap, idx) => (
                              <li key={idx} className="text-xs text-slate-700 leading-relaxed flex items-start gap-2 font-light">
                                <span className="text-amber-500 font-bold mt-0.5">•</span>
                                <span>{gap}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Custom Interview Prompts */}
                      <div className="p-4 border border-blue-100 bg-blue-50/10 rounded-xl">
                        <h4 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <HelpCircle className="w-4 h-4 text-blue-600" /> Gap-Probing Interview Questions
                        </h4>
                        <div className="space-y-3">
                          {selectedResult.interviewQuestions.map((question, idx) => (
                            <div key={idx} className="p-3 bg-white border border-blue-100/50 rounded-lg flex items-start gap-2.5">
                              <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                Q{idx + 1}
                              </span>
                              <p className="text-xs text-slate-700 font-light italic leading-relaxed">
                                "{question}"
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Candidate Outreaches Copy-Paste templates */}
                      <div className="border-t border-slate-100 pt-5">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Copy Email Outreaches</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Match Template (Accept / Schedule) */}
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between">
                            <div>
                              <p className="text-[10px] font-bold text-slate-500 uppercase">Invitation Template</p>
                              <p className="text-xs font-bold text-slate-800 mt-0.5">Schedule Phone Screening</p>
                              <p className="text-[11px] text-slate-500 mt-2 line-clamp-2 italic">
                                "Dear {selectedCandidate.name}, We were highly impressed by your experience..."
                              </p>
                            </div>
                            <button
                              onClick={() => handleCopy(
                                `Subject: Next Steps - ${activeJob.title} position at TalentLens\n\nDear ${selectedCandidate.name},\n\nThank you for submitting your application for the ${activeJob.title} position at our organization.\n\nOur AI evaluation agent analyzed your profile and highlighted several of your core strengths, including your relevant skills. We would love to schedule a 15-minute phone screening to discuss your experience, discuss details of the role, and address any questions you have.\n\nPlease let us know your availability over the next few business days.\n\nBest regards,\nRecruiting Team`,
                                `invitation-${selectedCandidate.id}`
                              )}
                              className="mt-3 py-1.5 bg-slate-900 text-white rounded text-[10px] font-bold hover:bg-slate-800 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedTextId === `invitation-${selectedCandidate.id}` ? 'Copied!' : 'Copy Invite Email'}
                            </button>
                          </div>

                          {/* Rejection Template */}
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between">
                            <div>
                              <p className="text-[10px] font-bold text-slate-500 uppercase">Archive Template</p>
                              <p className="text-xs font-bold text-slate-800 mt-0.5">Polite Rejection Outreach</p>
                              <p className="text-[11px] text-slate-500 mt-2 line-clamp-2 italic">
                                "Dear {selectedCandidate.name}, Thank you for your interest in the position..."
                              </p>
                            </div>
                            <button
                              onClick={() => handleCopy(
                                `Subject: Application Update - ${activeJob.title}\n\nDear ${selectedCandidate.name},\n\nThank you for taking the time to apply for the ${activeJob.title} opening. We appreciate your interest in joining our team.\n\nWhile your qualifications are impressive, we have decided to move forward with other candidates whose experience matches our mandatory requirements slightly closer at this time. We will keep your resume on file for future opportunities.\n\nWe wish you the very best in your job search.\n\nSincerely,\nRecruiting Team`,
                                `reject-${selectedCandidate.id}`
                              )}
                              className="mt-3 py-1.5 bg-slate-200 text-slate-700 rounded text-[10px] font-bold hover:bg-slate-300 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedTextId === `reject-${selectedCandidate.id}` ? 'Copied!' : 'Copy Polite Rejection'}
                            </button>
                          </div>
                        </div>
                      </div>

                    </>
                  )}

                  {/* DISPLAY ORIGINAL RESUME CARD */}
                  <div className="border-t border-slate-100 pt-5">
                    <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Resume Document Content</h4>
                    <div className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl max-h-96 overflow-y-auto">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3 text-xs text-slate-500">
                        <span className="font-mono flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> {selectedCandidate.fileName || 'Pasted_Resume.txt'}</span>
                        <span>Uploaded At: {new Date(selectedCandidate.uploadedAt).toLocaleString()}</span>
                      </div>
                      <pre className="text-[11px] text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
                        {selectedCandidate.textContent}
                      </pre>
                    </div>
                  </div>

                </div>

                {/* RIGHT CHAT WITH SCREENING AGENT DRAWER (COGNITIVE ENGINE) */}
                <div className="w-80 border-l border-slate-200 bg-slate-50/80 flex flex-col shrink-0 overflow-hidden">
                  
                  {/* Assistant Header banner */}
                  <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-slate-800" />
                      <h4 className="text-xs font-bold text-slate-800">Pipeline Assistant</h4>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                  </div>

                  {/* Message Stream */}
                  <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`max-w-[85%] rounded-2xl p-3 text-[11px] leading-relaxed flex flex-col ${
                          msg.sender === 'user'
                            ? 'bg-slate-900 text-white self-end rounded-tr-none shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-800 self-start rounded-tl-none shadow-sm'
                        }`}
                      >
                        <p className="font-light whitespace-pre-wrap">{msg.text}</p>
                        <span className={`text-[8px] font-semibold mt-1 self-end opacity-60 ${
                          msg.sender === 'user' ? 'text-slate-300' : 'text-slate-400'
                        }`}>
                          {msg.timestamp}
                        </span>
                      </div>
                    ))}
                    {isChatLoading && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-3 text-[11px] text-slate-500 self-start rounded-tl-none shadow-sm flex items-center gap-2 max-w-[80%]">
                        <span className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-bounce"></span>
                        <span className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1.5 h-1.5 bg-slate-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                        <span>Agent thinking...</span>
                      </div>
                    )}
                  </div>

                  {/* Suggest / shortcut prompts */}
                  <div className="p-2 border-t border-slate-100 bg-white/50 shrink-0 flex flex-wrap gap-1">
                    <button
                      onClick={() => handleQuickPrompt(`Compare candidate qualifications for ${activeJob.title}`)}
                      className="text-[9px] px-2 py-1 bg-white border border-slate-200 rounded text-slate-600 font-semibold hover:border-slate-400 cursor-pointer"
                    >
                      Compare candidates
                    </button>
                    <button
                      onClick={() => handleQuickPrompt(`Draft a customized phone screen schedule email for ${selectedCandidate.name}`)}
                      className="text-[9px] px-2 py-1 bg-white border border-slate-200 rounded text-slate-600 font-semibold hover:border-slate-400 cursor-pointer"
                    >
                      Draft outreach for {selectedCandidate.name.split(' ')[0]}
                    </button>
                  </div>

                  {/* Message Input bar */}
                  <form onSubmit={handleSendChatMessage} className="p-3 bg-white border-t border-slate-200 shrink-0 flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Ask about candidates, write emails..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      disabled={isChatLoading}
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none focus:border-slate-400 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isChatLoading}
                      className="p-2 bg-slate-950 text-white rounded-lg hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 transition-colors flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>

                </div>

              </div>

            </div>
          )}

        </section>

      </main>

      {/* ADD CANDIDATE RESUME MODAL DIALOG */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="p-6 border-b border-slate-150 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-blue-600" /> Ingest Candidate Resume
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Upload a document file or paste plaintext contents directly.</p>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-xs"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddCandidateSubmit} className="flex-1 flex flex-col overflow-hidden">
              
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                
                {/* File Upload drag-and-drop banner */}
                <div className="border border-dashed border-slate-300 rounded-xl p-5 bg-slate-50 text-center flex flex-col items-center justify-center gap-1.5 hover:bg-slate-100/50 transition-colors relative">
                  <Upload className="w-7 h-7 text-slate-400" />
                  <p className="text-xs font-semibold text-slate-700">Upload Resume File</p>
                  <p className="text-[10px] text-slate-400">Supports .txt, .md, .html, .json file formats</p>
                  <input
                    type="file"
                    accept=".txt,.md,.html,.json,.csv"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  {newCandidate.fileName && (
                    <span className="mt-2 text-[10px] font-mono text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded">
                      ✓ loaded file: {newCandidate.fileName}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Candidate Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alice Vance"
                      value={newCandidate.name}
                      onChange={(e) => setNewCandidate({ ...newCandidate, name: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Contact Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. alice.v@tech.io"
                      value={newCandidate.email}
                      onChange={(e) => setNewCandidate({ ...newCandidate, email: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phone Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +1 (555) 123-4567"
                    value={newCandidate.phone}
                    onChange={(e) => setNewCandidate({ ...newCandidate, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div className="flex-1 flex flex-col">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Resume Copy-Paste Content *</label>
                  <textarea
                    required
                    rows={8}
                    placeholder="Paste the candidate's complete professional bio, experience history, skills, and summary text here..."
                    value={newCandidate.textContent}
                    onChange={(e) => setNewCandidate({ ...newCandidate, textContent: e.target.value })}
                    className="w-full flex-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-normal focus:outline-none focus:border-slate-400 font-sans leading-relaxed"
                  ></textarea>
                </div>

              </div>

              {/* Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-150 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-950 text-white rounded-xl text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Add and Screen Candidate
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
