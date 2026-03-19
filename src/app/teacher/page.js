'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  LineChart, Line, Cell, PieChart, Pie
} from 'recharts';

export default function TeacherPortal() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' or 'exams'
  const [examsList, setExamsList] = useState([]);
  const [currentEditingExam, setCurrentEditingExam] = useState(null);
  const [examQuestions, setExamQuestions] = useState([]);
  const [loadingExams, setLoadingExams] = useState(false);
  
  const [selectedExamStats, setSelectedExamStats] = useState(null);
  const [examSpecificResults, setExamSpecificResults] = useState([]);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ loading: false, message: '', error: false });
  const [results, setResults] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        setIsLoggedIn(true);
        loadResults();
        loadExams();
      } else {
        setLoginError(data.message || 'Invalid credentials');
      }
    } catch (err) {
      setLoginError('Server error. Please try again later.');
    }
  };

  const [manualQuestion, setManualQuestion] = useState({
    examName: '',
    question: '',
    options: ['', '', '', ''],
    correctAnswer: 'A',
    marks: 1,
    imageUrl: ''
  });

  const handleFileUpload = async (e) => {
    e.preventDefault();
    const file = e.target.pdf.files[0];
    const mode = e.target.mode.value;
    if (!file) return;

    setUploadStatus({ loading: true, message: 'Processing PDF/JSON...', error: false });
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('mode', mode);

    try {
      const res = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setUploadStatus({ loading: false, message: data.message, error: false });
        loadExams();
        setTimeout(() => setShowUploadModal(false), 1500);
      } else {
        setUploadStatus({ loading: false, message: data.error || 'Upload failed', error: true });
      }
    } catch (err) {
      setUploadStatus({ loading: false, message: 'Error uploading file.', error: true });
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setUploadStatus({ loading: true, message: 'Adding question...', error: false });
    
    try {
      const res = await fetch('/api/upload-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          mode: 'append', 
          questions: [{
            ...manualQuestion,
            options: manualQuestion.options.filter(o => o.trim() !== '')
          }]
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUploadStatus({ loading: false, message: 'Question added successfully!', error: false });
        setManualQuestion({ ...manualQuestion, question: '', imageUrl: '' });
        loadExams();
        setTimeout(() => setShowUploadModal(false), 1500);
      } else {
        setUploadStatus({ loading: false, message: data.error || 'Failed to add', error: true });
      }
    } catch (err) {
      setUploadStatus({ loading: false, message: 'Error adding question.', error: true });
    }
  };

  const loadResults = async () => {
    setLoadingResults(true);
    try {
      const res = await fetch('/api/results');
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingResults(false);
    }
  };

  const loadExamResults = async (name) => {
    setSelectedExamStats(name);
    try {
      const res = await fetch(`/api/results?examName=${encodeURIComponent(name)}`);
      const data = await res.json();
      // Format data: group by score range or just student scores for a bar chart
      const chartData = data.map(r => ({
        name: r.name.split(' ')[0], // only first name for chart
        score: r.score,
        total: r.total,
        percentage: (r.score / r.total) * 100
      })).reverse(); // Oldest first for chart progression
      setExamSpecificResults(chartData);
    } catch (err) {
      console.error(err);
    }
  };

  const loadExams = async () => {
    setLoadingExams(true);
    try {
      const res = await fetch('/api/exams');
      const data = await res.json();
      setExamsList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingExams(false);
    }
  };

  const deleteExam = async (name) => {
    if (!confirm(`Are you sure you want to delete "${name}"? all questions will be lost.`)) return;
    try {
      const res = await fetch(`/api/exams?examName=${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (res.ok) loadExams();
    } catch (err) {
      alert('Failed to delete exam');
    }
  };

  const loadExamQuestions = async (name) => {
    setCurrentEditingExam(name);
    try {
      const res = await fetch(`/api/questions?examName=${encodeURIComponent(name)}`);
      const data = await res.json();
      setExamQuestions(data);
    } catch (err) {
      alert('Failed to load questions');
    }
  };

  const updateQuestion = async (id, updatedData) => {
    try {
      const res = await fetch(`/api/questions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      if (res.ok) {
        setExamQuestions(prev => prev.map(q => q._id === id ? { ...q, ...updatedData } : q));
      }
    } catch (err) {
      alert('Update failed');
    }
  };

  const deleteQuestion = async (id) => {
    if (!confirm('Delete this question?')) return;
    try {
      const res = await fetch(`/api/questions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setExamQuestions(prev => prev.filter(q => q._id !== id));
      }
    } catch (err) {
      alert('Delete failed');
    }
  };

  const addNewQuestionToCurrentExam = async () => {
    if (!currentEditingExam) return;
    try {
      const res = await fetch('/api/upload-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          mode: 'append', 
          questions: [{
            examName: currentEditingExam,
            question: 'New Question',
            options: ['Option A', 'Option B', 'Option C', 'Option D'],
            correctAnswer: 'A',
            marks: 1
          }]
        })
      });
      if (res.ok) {
        loadExamQuestions(currentEditingExam); // Reload list
      }
    } catch (err) {
      alert('Failed to add question');
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="container" style={{ maxWidth: '450px' }}>
        <div className="card">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '2.5rem' }}>Teacher Portal</h1>
            <p style={{ color: 'var(--text-muted)' }}>Login to manage your exams and results</p>
          </div>
          
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label>Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="teacher@mcq.com" />
            </div>
            <div className="input-group">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            {loginError && <div className="message error">{loginError}</div>}
            <button type="submit" className="btn">Sign In</button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <Link href="/" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.875rem' }}>
              ← Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '1200px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ textAlign: 'left', fontSize: '2rem', marginBottom: '0.25rem' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Welcome back, Teacher</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => setIsLoggedIn(false)} className="btn btn-secondary" style={{ width: 'auto' }}>
            Sign Out
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
        <button onClick={() => setActiveTab('dashboard')} style={{ background: 'none', border: 'none', color: activeTab === 'dashboard' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 600, cursor: 'pointer', borderBottom: activeTab === 'dashboard' ? '2px solid var(--primary)' : 'none', padding: '0.5rem 1rem' }}>Overview</button>
        <button onClick={() => { setActiveTab('exams'); loadExams(); }} style={{ background: 'none', border: 'none', color: activeTab === 'exams' ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 600, cursor: 'pointer', borderBottom: activeTab === 'exams' ? '2px solid var(--primary)' : 'none', padding: '0.5rem 1rem' }}>Manage Exams</button>
      </div>

      {activeTab === 'dashboard' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
          {/* Overview View (Results & Stats) */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', marginBottom: 0 }}>Student Results</h2>
              <button onClick={loadResults} disabled={loadingResults} className="hover-link" style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}>{loadingResults ? 'Loading...' : '↻ Refresh'}</button>
            </div>
            
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '1.5rem', height: '250px' }}>
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={results.reduce((acc, curr) => {
                   const existing = acc.find(a => a.name === curr.examName);
                   if (existing) existing.count += 1;
                   else acc.push({ name: curr.examName, count: 1 });
                   return acc;
                 }, [])}>
                   <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                   <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                   <YAxis stroke="var(--text-muted)" fontSize={11} />
                   <Tooltip contentStyle={{ background: '#1f2937', border: 'none', borderRadius: '8px' }} />
                   <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Participants" />
                 </BarChart>
               </ResponsiveContainer>
               <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Overall Participant Distribution</p>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.75rem' }}>Student</th>
                    <th style={{ padding: '0.75rem' }}>Exam</th>
                    <th style={{ padding: '0.75rem' }}>Score</th>
                    <th style={{ padding: '0.75rem' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {results.length === 0 ? <tr><td colSpan="4" style={{ textAlign: 'center', padding: '3rem' }}>No results found.</td></tr> : results.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.75rem' }}>{r.name}</td>
                      <td style={{ padding: '0.75rem' }}>{r.examName}</td>
                      <td style={{ padding: '0.75rem' }}>{r.score}/{r.total}</td>
                      <td style={{ padding: '0.75rem' }}><button onClick={() => setSelectedStudent(r)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>View Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Manage Exams View */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', marginBottom: 0 }}>All Available Exams</h2>
              <button onClick={() => { setShowUploadModal(true); setUploadStatus({ loading: false, message: '', error: false }); }} className="btn" style={{ width: 'auto', background: 'var(--primary)', color: 'white' }}>＋ Add New Exam</button>
            </div>
            {loadingExams ? <p>Loading exams...</p> : (
              <div className="list-container">
                {examsList.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', border: '1px dashed var(--border-color)', borderRadius: '20px' }}>
                    <p style={{ color: 'var(--text-muted)' }}>No exams found. Click "Add New Exam" to create one.</p>
                  </div>
                ) : examsList.map(name => (
                  <div key={name} className="list-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>{name}</span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => loadExamResults(name)} className="btn btn-secondary" style={{ width: 'auto', padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}>Analytics</button>
                      <button onClick={() => loadExamQuestions(name)} className="btn btn-secondary" style={{ width: 'auto', padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}>Edit Questions</button>
                      <button onClick={() => deleteExam(name)} className="btn" style={{ width: 'auto', padding: '0.25rem 0.75rem', fontSize: '0.875rem', backgroundColor: 'var(--danger)' }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload/Add Exam Modal */}
      {showUploadModal && (
        <div className="modal" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', padding: '2.5rem' }}>
             <button onClick={() => setShowUploadModal(false)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
             
             <h2 style={{ fontSize: '1.75rem', marginBottom: '2rem', textAlign: 'center' }}>Create New Exam</h2>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '1.25rem', color: 'var(--primary)', fontWeight: 700 }}>OPTION 1: BULK UPLOAD (PDF/JSON)</h3>
                  <form onSubmit={handleFileUpload}>
                    <div className="input-group">
                      <label style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem', padding: '1.5rem', border: '2px dashed var(--border-color)', borderRadius: '12px', transition: 'all 0.2s' }}>
                        <span style={{ fontSize: '2.5rem' }}>📁</span>
                        <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>Drop file here or click to browse</span>
                        <input type="file" name="pdf" accept=".pdf,.json" required style={{ display: 'none' }} />
                      </label>
                    </div>
                    <div className="input-group">
                      <label style={{ fontSize: '0.8125rem' }}>Upload Mode</label>
                      <select name="mode" defaultValue="replace">
                        <option value="replace">Create New Exam (Default)</option>
                        <option value="append">Append to Existing</option>
                      </select>
                    </div>
                    {uploadStatus.message && !uploadStatus.error && uploadStatus.message.includes('Processing') ? null : uploadStatus.message && <div style={{ marginBottom: '1rem' }} className={`message ${uploadStatus.error ? 'error' : 'success'}`}>{uploadStatus.message}</div>}
                    <button type="submit" disabled={uploadStatus.loading} className="btn">{uploadStatus.loading ? 'Processing...' : 'Upload & Generate Questions'}</button>
                  </form>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.5rem', borderRadius: '16px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '1rem', marginBottom: '1.25rem', color: 'var(--primary)', fontWeight: 700 }}>OPTION 2: QUICK ADD SINGLE QUESTION</h3>
                  <form onSubmit={handleManualSubmit}>
                    <div className="input-group">
                      <label style={{ fontSize: '0.8125rem' }}>Exam Name</label>
                      <input type="text" value={manualQuestion.examName} onChange={e => setManualQuestion({...manualQuestion, examName: e.target.value})} placeholder="e.g. general knowledge" required />
                    </div>
                    <div className="input-group">
                      <label style={{ fontSize: '0.8125rem' }}>Question</label>
                      <input type="text" value={manualQuestion.question} onChange={e => setManualQuestion({...manualQuestion, question: e.target.value})} placeholder="Write your question here..." required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                      {manualQuestion.options.map((opt, i) => (
                        <div className="input-group" key={i} style={{ marginBottom: 0 }}>
                          <label style={{ fontSize: '0.75rem' }}>Option {['A','B','C','D'][i]}</label>
                          <input type="text" value={opt} onChange={e => {
                            const newOpts = [...manualQuestion.options];
                            newOpts[i] = e.target.value;
                            setManualQuestion({...manualQuestion, options: newOpts});
                          }} required placeholder={`Choice ${i+1}`} />
                        </div>
                      ))}
                    </div>
                    <button type="submit" disabled={uploadStatus.loading} className="btn btn-secondary" style={{ background: 'var(--primary)', color: 'white', border: 'none' }}>Save Question & Close</button>
                  </form>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Edit Questions Modal */}
      {currentEditingExam && (
        <div className="modal" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ maxWidth: '1000px', width: '95%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', padding: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem', background: 'var(--card-bg)', zIndex: 10, paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', position: 'sticky', top: '-1.5rem', marginTop: '-1.5rem' }}>
              <div>
                <h2 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Editing Content</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Exam: <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{currentEditingExam}</span></p>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button onClick={addNewQuestionToCurrentExam} className="btn btn-secondary" style={{ width: 'auto', background: 'var(--success)', color: 'white', border: 'none' }}>＋ Add Question</button>
                <button onClick={() => setCurrentEditingExam(null)} className="btn btn-secondary" style={{ width: 'auto' }}>Close Editor</button>
              </div>
            </div>
            
            <div className="list-container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {examQuestions.length === 0 ? <p style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>Fetching questions for this exam...</p> : examQuestions.map((q, idx) => (
                <div key={q._id} className="question-block" style={{ padding: '2rem', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Question {idx+1}</label>
                      <input type="text" defaultValue={q.question} onBlur={(e) => updateQuestion(q._id, { question: e.target.value })} style={{ width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.1)', fontSize: '1.25rem', fontWeight: 600, padding: '0.75rem 0', color: 'white' }} />
                    </div>
                    <button onClick={() => deleteQuestion(q._id)} style={{ color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)', border: 'none', cursor: 'pointer', fontSize: '1rem', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }} className="hover-danger">✕</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                    {q.options.map((opt, i) => (
                      <div key={i} className="input-group" style={{ marginBottom: 0 }}>
                         <label style={{ fontSize: '0.75rem', fontWeight: 500 }}>Option {['A','B','C','D'][i]}</label>
                         <input type="text" defaultValue={opt} onBlur={(e) => {
                           const newOpts = [...q.options];
                           newOpts[i] = e.target.value;
                           updateQuestion(q._id, { options: newOpts });
                         }} style={{ padding: '0.75rem', borderRadius: '10px' }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: '2rem', display: 'flex', flexWrap: 'wrap', gap: '3rem', alignItems: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem' }}>
                     <div style={{ minWidth: '150px' }}>
                       <label style={{ fontSize: '0.8125rem', display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Correct Answer</label>
                       <select defaultValue={q.correctAnswer} onChange={(e) => updateQuestion(q._id, { correctAnswer: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px' }}>
                         {['A','B','C','D'].map(l => <option key={l} value={l}>Option {l}</option>)}
                       </select>
                     </div>
                     <div style={{ flex: 2, minWidth: '300px' }}>
                       <label style={{ fontSize: '0.8125rem', display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Image Attachment (URL)</label>
                       <input type="text" placeholder="https://image-hosting.com/my-image.jpg" defaultValue={q.imageUrl} onBlur={(e) => updateQuestion(q._id, { imageUrl: e.target.value })} style={{ width: '100%', padding: '0.75rem', borderRadius: '10px' }} />
                     </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Exam Analytics Modal */}
      {selectedExamStats && (
        <div className="modal" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ maxWidth: '1000px', width: '95%', maxHeight: '90vh', overflowY: 'auto', position: 'relative', padding: '2.5rem' }}>
             <button onClick={() => setSelectedExamStats(null)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
             
             <h2 style={{ fontSize: '1.75rem', marginBottom: '2rem' }}>Performance Analytics: {selectedExamStats}</h2>
             
             <div style={{ background: 'rgba(255,255,255,0.02)', padding: '2rem', borderRadius: '24px', border: '1px solid var(--border-color)', marginBottom: '2.5rem' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', fontWeight: 600 }}>Score Distribution (Students)</h3>
                <div style={{ width: '100%', height: '350px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={examSpecificResults}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ background: '#1f2937', border: '1px solid var(--border-color)', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)' }}
                        itemStyle={{ color: 'var(--primary)', fontWeight: 600 }}
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      />
                      <Legend verticalAlign="top" height={36}/>
                      <Bar dataKey="score" fill="var(--primary)" name="Total Score" radius={[6, 6, 0, 0]} barSize={40}>
                         {examSpecificResults.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.percentage >= 80 ? '#10b981' : entry.percentage >= 40 ? 'var(--primary)' : '#ef4444'} />
                         ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </div>

             <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>Raw Result Data</h3>
             <div style={{ overflowX: 'auto' }}>
               <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 0.5rem' }}>
                 <thead>
                   <tr style={{ textAlign: 'left' }}>
                     <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8125rem', textTransform: 'uppercase' }}>Student Name</th>
                     <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8125rem', textTransform: 'uppercase' }}>Points Earned</th>
                     <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8125rem', textTransform: 'uppercase' }}>Progress</th>
                     <th style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8125rem', textTransform: 'uppercase' }}>Status</th>
                   </tr>
                 </thead>
                 <tbody>
                   {examSpecificResults.length === 0 ? (
                     <tr><td colSpan="4" style={{ textAlign: 'center', padding: '3rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>No student data recorded for this exam yet.</td></tr>
                   ) : (
                     examSpecificResults.map((r, i) => (
                       <tr key={i} style={{ background: 'rgba(255,255,255,0.02)' }}>
                         <td style={{ padding: '1rem', fontWeight: 600, borderRadius: '12px 0 0 12px' }}>{r.name}</td>
                         <td style={{ padding: '1rem' }}>{r.score} / {r.total}</td>
                         <td style={{ padding: '1rem' }}>
                            <div style={{ width: '100px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px', overflow: 'hidden' }}>
                              <div style={{ width: `${r.percentage}%`, height: '100%', background: r.percentage >= 40 ? 'var(--success)' : 'var(--danger)' }}></div>
                            </div>
                         </td>
                         <td style={{ padding: '1rem', borderRadius: '0 12px 12px 0' }}>
                           <span style={{ color: r.percentage >= 40 ? 'var(--success)' : 'var(--danger)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>{r.percentage >= 40 ? 'Passed' : 'Failed'}</span>
                         </td>
                       </tr>
                     ))
                   )}
                 </tbody>
               </table>
             </div>
          </div>
        </div>
      )}

      {/* Result Modal helper */}
      {selectedStudent && (
        <div className="modal" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1100, backdropFilter: 'blur(10px)' }}>
          <div className="card" style={{ maxWidth: '800px', width: '90%', maxHeight: '85vh', overflowY: 'auto', position: 'relative', padding: '2.5rem' }}>
             <button onClick={() => setSelectedStudent(null)} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
             
             <div style={{ marginBottom: '2.5rem' }}>
                <h2 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>{selectedStudent.name}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>{selectedStudent.examName} • Total Score: <strong style={{ color: 'white' }}>{selectedStudent.score}/{selectedStudent.total}</strong></p>
             </div>

             <div className="list-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
               {selectedStudent.answers.map((ans, i) => {
                 const isCorrect = ans.student === ans.correct;
                 return (
                   <div key={i} className="question-block" style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderLeft: `6px solid ${isCorrect ? 'var(--success)' : 'var(--danger)'}`, borderRadius: '16px' }}>
                     <div style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', color: 'white' }}>Q{i+1}: {ans.q}</div>
                     <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem' }}>
                       <div style={{ display: 'flex', flexDirection: 'column' }}>
                         <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Selected</span>
                         <strong style={{ color: isCorrect ? 'var(--success)' : 'var(--danger)', fontSize: '1.1rem' }}>{ans.student || 'None'}</strong>
                       </div>
                       <div style={{ display: 'flex', flexDirection: 'column' }}>
                         <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Correct</span>
                         <strong style={{ color: 'var(--success)', fontSize: '1.1rem' }}>{ans.correct}</strong>
                       </div>
                     </div>
                   </div>
                 );
               })}
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
