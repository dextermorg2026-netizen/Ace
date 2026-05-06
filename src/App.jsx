import React, { useState, useEffect, useMemo } from 'react';
import { format, addDays, subDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { db, doc, getDoc, setDoc } from './firebase';
import './App.css'; // Just keeping it imported in case of legacy, but mostly Tailwind now

const TIME_SLOTS = [
  { id: '12pm', title: '12 PM (Noon)', desc: 'Mid-day system sync and architectural review', color: 'bg-primary', shadow: 'shadow-primary/10', textOn: 'text-on-primary' },
  { id: '6pm', title: '6 PM (Evening)', desc: 'End of shift technical handover and sprint updates', color: 'bg-secondary', shadow: 'shadow-secondary/10', textOn: 'text-on-secondary' },
  { id: '11pm', title: '11 PM (Night)', desc: 'Late night monitoring and automated maintenance logs', color: 'bg-primary-container', shadow: 'shadow-outline-variant/10', textOn: 'text-on-surface-variant' }
];

function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [currentUser, setCurrentUser] = useState('person1'); // 'person1' = Ms Dahmer, 'person2' = Sicario
  const [currentDate, setCurrentDate] = useState(new Date());
  const [logs, setLogs] = useState({ '12pm': [], '6pm': [], '11pm': [] });
  const [newPoints, setNewPoints] = useState({ '12pm': '', '6pm': '', '11pm': '' });
  const [saveStatuses, setSaveStatuses] = useState({ '12pm': 'idle', '6pm': 'idle', '11pm': 'idle' });
  const [dbError, setDbError] = useState(false);

  const dateKey = format(currentDate, 'yyyy-MM-dd');
  const userDisplayName = currentUser === 'person1' ? 'Dahmer' : 'Sicario';

  useEffect(() => {
    if (showWelcome) return;

    const fetchLogs = async () => {
      if (!db) { setDbError(true); return; }
      try {
        const docRef = doc(db, 'daily_logs', dateKey);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setLogs({
            '12pm': data[`${currentUser}_12pm`] || [],
            '6pm': data[`${currentUser}_6pm`] || [],
            '11pm': data[`${currentUser}_11pm`] || []
          });
        } else {
          setLogs({ '12pm': [], '6pm': [], '11pm': [] });
        }
        setSaveStatuses({ '12pm': 'saved', '6pm': 'saved', '11pm': 'saved' });
      } catch (error) {
        console.error("Error fetching logs:", error);
        setDbError(true);
      }
    };
    fetchLogs();
  }, [dateKey, currentUser, showWelcome]);

  const handleNewPointChange = (slotId, value) => {
    setNewPoints(prev => ({ ...prev, [slotId]: value }));
  };

  const handleAddPoint = (slotId, e) => {
    e.preventDefault();
    const pointText = newPoints[slotId].trim();
    if (!pointText) return;
    
    setLogs(prev => ({ ...prev, [slotId]: [...prev[slotId], pointText] }));
    setNewPoints(prev => ({ ...prev, [slotId]: '' }));
    setSaveStatuses(prev => ({ ...prev, [slotId]: 'unsaved' }));
  };

  const handleRemovePoint = (slotId, indexToRemove) => {
    setLogs(prev => ({ 
      ...prev, 
      [slotId]: prev[slotId].filter((_, i) => i !== indexToRemove) 
    }));
    setSaveStatuses(prev => ({ ...prev, [slotId]: 'unsaved' }));
  };

  const saveLog = async (slotId) => {
    if (!db) { setDbError(true); return; }
    setSaveStatuses(prev => ({ ...prev, [slotId]: 'saving' }));
    try {
      const docRef = doc(db, 'daily_logs', dateKey);
      await setDoc(docRef, { [`${currentUser}_${slotId}`]: logs[slotId] }, { merge: true });
      setSaveStatuses(prev => ({ ...prev, [slotId]: 'saved' }));
    } catch (error) {
      setSaveStatuses(prev => ({ ...prev, [slotId]: 'error' }));
      setDbError(true);
    }
  };

  const daysInMonth = useMemo(() => {
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  if (showWelcome) {
    return (
      <div className="fixed inset-0 bg-surface z-50 flex items-center justify-center p-4">
        <div className="bg-surface-container border border-outline-variant/20 p-lg rounded-2xl max-w-[448px] w-full shadow-2xl text-center space-y-lg relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary-container"></div>
          <div>
            <h1 className="font-headline-xl text-headline-xl text-primary font-bold mb-sm">Welcome back</h1>
            <p className="text-on-surface-variant font-body-md">Select your profile to continue to the activity dashboard.</p>
          </div>
          <div className="grid grid-cols-1 gap-md">
            <button 
              onClick={() => { setCurrentUser('person1'); setShowWelcome(false); }}
              className="flex items-center p-md bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/10 rounded-xl transition-all group"
            >
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-headline-md mr-md group-hover:scale-110 transition-transform">D</div>
              <div className="text-left">
                <div className="font-headline-md text-on-surface">Dahmer</div>
              </div>
            </button>
            <button 
              onClick={() => { setCurrentUser('person2'); setShowWelcome(false); }}
              className="flex items-center p-md bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/10 rounded-xl transition-all group"
            >
              <div className="w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center text-secondary font-headline-md mr-md group-hover:scale-110 transition-transform">S</div>
              <div className="text-left">
                <div className="font-headline-md text-on-surface">Sicario</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface text-on-surface flex min-h-screen overflow-hidden">

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {dbError && (
          <div className="bg-error/10 border-b border-error text-error p-2 text-center text-sm font-medium shrink-0">
            Database connection failed. Please verify your Firebase configuration in src/firebase.js.
          </div>
        )}

        {/* TopNavBar */}
        <header className="flex flex-wrap justify-between items-center w-full px-4 md:px-margin py-3 md:h-16 bg-surface-container-low border-b border-outline-variant/10 z-10 shrink-0 gap-y-3">
          <div className="flex items-center gap-2 md:gap-md">
            <span className="font-headline-md text-headline-md font-bold text-primary hidden sm:block">LogTech</span>
            <div className="hidden sm:block h-6 w-px bg-outline-variant/20 mx-sm"></div>
            <div className="flex items-center gap-2 bg-surface-container-highest/50 px-3 py-1.5 rounded-full">
              <span className="material-symbols-outlined text-primary text-sm">calendar_today</span>
              <span className="font-label-md text-label-md text-on-surface whitespace-nowrap">{format(currentDate, 'MMM d, yyyy')}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 md:gap-lg">
            <div className="flex bg-surface-container-highest rounded-full p-1 border border-outline-variant/10">
              <button 
                onClick={() => setCurrentUser('person1')}
                className={`px-4 md:px-md py-1.5 rounded-full font-label-md text-label-md transition-all whitespace-nowrap ${currentUser === 'person1' ? 'bg-primary text-on-primary shadow-lg' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                Dahmer
              </button>
              <button 
                onClick={() => setCurrentUser('person2')}
                className={`px-4 md:px-md py-1.5 rounded-full font-label-md text-label-md transition-all whitespace-nowrap ${currentUser === 'person2' ? 'bg-primary text-on-primary shadow-lg' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                Sicario
              </button>
            </div>
            <div className="hidden md:flex items-center gap-md text-on-surface-variant">
              <button className="material-symbols-outlined hover:text-primary transition-colors">settings</button>
              <div className="w-8 h-8 rounded-full overflow-hidden border border-primary/30 flex items-center justify-center bg-surface-variant font-bold text-primary">
                {userDisplayName.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* Main Dashboard Area */}
        <main className="flex-1 flex flex-col xl:flex-row overflow-y-auto xl:overflow-hidden">
          {/* Feed Content */}
          <div className="flex-1 xl:overflow-y-auto p-4 md:p-margin space-y-4 md:space-y-lg custom-scrollbar">
            <section className="grid grid-cols-1 gap-lg">
              {TIME_SLOTS.map(slot => {
                const status = saveStatuses[slot.id];
                const isSaved = status === 'saved';
                const isSaving = status === 'saving';
                
                return (
                  <div key={slot.id} className="bg-surface-container-low border border-outline-variant/10 rounded-xl p-4 md:p-md shadow-sm relative overflow-hidden group">
                    <div className={`absolute top-0 left-0 w-1 h-full ${slot.color}`}></div>
                    <div className="flex justify-between items-start mb-md">
                      <div>
                        <h3 className="font-headline-md text-headline-md text-on-surface">{slot.title}</h3>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">{slot.desc}</p>
                      </div>
                      <div className="flex items-center gap-sm">
                        <span className={`flex items-center gap-xs font-label-md text-label-md ${status === 'saved' ? 'text-tertiary' : status === 'saving' ? 'text-secondary animate-pulse' : status === 'unsaved' ? 'text-primary' : 'text-on-surface-variant opacity-40'}`}>
                          <span className={`w-2 h-2 rounded-full ${status === 'saved' ? 'bg-tertiary' : status === 'saving' ? 'bg-secondary' : status === 'unsaved' ? 'bg-primary' : 'bg-outline-variant'}`}></span>
                          {status === 'saved' ? 'Saved' : status === 'saving' ? 'Saving...' : status === 'unsaved' ? 'Unsaved' : 'Idle'}
                        </span>
                      </div>
                    </div>
                    <div className="bg-surface-container-lowest border border-outline-variant/20 rounded-lg p-md text-on-surface font-body-md transition-all">
                      <ul className="space-y-sm mb-md min-h-[60px]">
                        {Array.isArray(logs[slot.id]) && logs[slot.id].length > 0 ? (
                          logs[slot.id].map((point, index) => (
                            <li key={index} className="flex items-start gap-sm group">
                              <span className="material-symbols-outlined text-primary text-[18px] mt-0.5 shrink-0">play_arrow</span>
                              <span className="flex-1 break-words leading-tight">{point}</span>
                              <button 
                                onClick={() => handleRemovePoint(slot.id, index)}
                                className="opacity-0 group-hover:opacity-100 text-error hover:bg-error/10 p-1 rounded transition-all shrink-0"
                              >
                                <span className="material-symbols-outlined text-sm">close</span>
                              </button>
                            </li>
                          ))
                        ) : (
                          <li className="text-on-surface-variant opacity-50 italic text-sm flex items-center justify-center h-full pt-4">No activities logged yet.</li>
                        )}
                      </ul>
                      <form onSubmit={(e) => handleAddPoint(slot.id, e)} className="flex gap-sm">
                        <input 
                          type="text"
                          value={newPoints[slot.id]}
                          onChange={(e) => handleNewPointChange(slot.id, e.target.value)}
                          placeholder="Add an activity point..."
                          className="flex-1 bg-surface border border-outline-variant/20 rounded-lg px-sm py-2 text-sm focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                        />
                        <button 
                          type="submit"
                          disabled={!newPoints[slot.id].trim()}
                          className="bg-primary text-on-primary px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 font-bold transition-all flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-sm mr-1">add</span> Add
                        </button>
                      </form>
                    </div>
                    <div className="mt-md flex justify-end">
                      <button 
                        onClick={() => saveLog(slot.id)}
                        disabled={isSaved || isSaving}
                        className={`${isSaved ? 'bg-surface-variant text-on-surface-variant opacity-50 cursor-not-allowed' : `${slot.color} ${slot.textOn} shadow-lg ${slot.shadow} hover:opacity-90 active:scale-95`} px-lg py-sm rounded-lg font-label-md text-label-md font-bold transition-all`}
                      >
                        {isSaving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>


            <div className="pb-xl"></div>
          </div>

          {/* Calendar Section */}
          <aside className="w-full xl:w-80 bg-surface-container-low xl:border-l border-t xl:border-t-0 border-outline-variant/10 p-4 md:p-margin flex flex-col gap-4 md:gap-lg xl:overflow-y-auto custom-scrollbar shrink-0">
            <div className="space-y-base">
              <h4 className="font-headline-md text-headline-md text-on-surface">Browse Dates</h4>
              <p className="font-label-md text-label-md text-on-surface-variant">Navigate history logs</p>
            </div>
            
            {/* Calendar Widget */}
            <div className="bg-surface-container-highest/30 rounded-xl p-md border border-outline-variant/10">
              <div className="flex items-center justify-between mb-md">
                <span className="font-label-md text-label-md text-on-surface">{format(currentDate, 'MMMM yyyy')}</span>
                <div className="flex gap-xs">
                  <button onClick={() => setCurrentDate(prev => subDays(prev, 1))} className="material-symbols-outlined text-sm text-on-surface-variant hover:text-primary p-1 rounded-full hover:bg-surface-variant">chevron_left</button>
                  <button onClick={() => setCurrentDate(prev => addDays(prev, 1))} className="material-symbols-outlined text-sm text-on-surface-variant hover:text-primary p-1 rounded-full hover:bg-surface-variant">chevron_right</button>
                </div>
              </div>
              
              <div className="grid grid-cols-7 gap-y-sm text-center">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <div key={i} className="text-[10px] font-bold text-on-surface-variant uppercase">{d}</div>
                ))}
                
                {/* Pad start of month */}
                {Array.from({ length: daysInMonth[0].getDay() }).map((_, i) => (
                  <div key={`pad-${i}`} className="p-1"></div>
                ))}
                
                {daysInMonth.map((day, i) => {
                  const isSelected = isSameDay(day, currentDate);
                  return (
                    <div 
                      key={i} 
                      onClick={() => setCurrentDate(day)}
                      className={`p-1 text-label-md rounded-full cursor-pointer transition-all ${isSelected ? 'bg-primary text-on-primary font-bold shadow-md' : 'text-on-surface hover:bg-primary/10'}`}
                    >
                      {format(day, 'd')}
                    </div>
                  );
                })}
              </div>
            </div>


          </aside>
        </main>
      </div>
    </div>
  );
}

export default App;
