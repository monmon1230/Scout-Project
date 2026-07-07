"use client";

import React, { useEffect, useState } from "react";
import NavBar from "@/app/Components/shared/NavBar";
import { FaUserPlus, FaCalendarPlus, FaUserCheck, FaFileDownload, FaSearch, FaChevronRight, FaPlus, FaTrashAlt } from "react-icons/fa";
import { useRouter } from "next/navigation";

export default function AttendancePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("checklist"); // checklist, members, reports

  // Data states
  const [members, setMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [checklist, setChecklist] = useState([]); // [{ memberId, status, checkIn, checkOut }]
  const [reports, setReports] = useState({ monthly: [], yearly: [] });

  // Modals & Forms
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [newMember, setNewMember] = useState({
    full_name: "", phone_number: "", church_service: "", team: "", notes: "", user_id: ""
  });
  const [newEvent, setNewEvent] = useState({
    title: "", event_date: "", type: "Service"
  });

  // Search & Loading
  const [memberSearch, setMemberSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/me");
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
        if (!["owner", "admin"].includes(data.role?.toLowerCase())) {
          router.push("/profile");
        }
      } else {
        router.push("/login");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAttendanceData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Events
      const resEv = await fetch("/api/attendance?action=events");
      const dataEv = await resEv.json();
      const evList = dataEv.events || [];
      setEvents(evList);

      if (evList.length > 0 && !selectedEventId) {
        setSelectedEventId(evList[0].id.toString());
      }

      // 2. Fetch Members
      const resMem = await fetch(`/api/attendance?action=members&q=${memberSearch}`);
      const dataMem = await resMem.json();
      setMembers(dataMem.members || []);

      // 3. Fetch Reports
      const resRep = await fetch("/api/attendance?action=reports");
      const dataRep = await resRep.json();
      setReports(dataRep || { monthly: [], yearly: [] });

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchAttendanceData();
    }
  }, [currentUser, memberSearch]);

  // Fetch checklist records whenever selected event changes
  useEffect(() => {
    if (!selectedEventId) return;

    const fetchChecklist = async () => {
      try {
        const res = await fetch(`/api/attendance?action=event_records&eventId=${selectedEventId}`);
        const data = await res.json();
        const records = data.records || [];

        // Build checklist status mapping
        const chk = members.map((m) => {
          const rec = records.find((r) => r.member_id === m.id);
          return {
            memberId: m.id,
            full_name: m.full_name,
            church_service: m.church_service,
            status: rec?.status || "absent",
            checkIn: rec?.check_in_time || "",
            checkOut: rec?.check_out_time || ""
          };
        });
        setChecklist(chk);
      } catch (err) {
        console.error(err);
      }
    };

    if (members.length > 0) {
      fetchChecklist();
    }
  }, [selectedEventId, members]);

  // Toggle checklist status
  const handleToggleChecklistStatus = (memberId) => {
    setChecklist((prev) =>
      prev.map((c) => {
        if (c.memberId === memberId) {
          const nextStatus = c.status === "present" ? "absent" : "present";
          return {
            ...c,
            status: nextStatus,
            checkIn: nextStatus === "present" ? new Date().toISOString() : ""
          };
        }
        return c;
      })
    );
  };

  // Submit attendance records
  const handleSubmitAttendance = async () => {
    try {
      const res = await fetch("/api/attendance?action=record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEventId,
          records: checklist
        })
      });

      const data = await res.json();
      if (res.ok) {
        alert("Attendance submitted successfully!");
        fetchAttendanceData();
      } else {
        alert(data.message || "Failed to submit attendance.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Create member profile
  const handleCreateMember = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/attendance?action=member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMember)
      });
      if (res.ok) {
        setNewMember({
          full_name: "", phone_number: "", church_service: "", team: "", notes: "", user_id: ""
        });
        setShowMemberModal(false);
        fetchAttendanceData();
      } else {
        const data = await res.json();
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Create event
  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/attendance?action=event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEvent)
      });
      if (res.ok) {
        setNewEvent({ title: "", event_date: "", type: "Service" });
        setShowEventModal(false);
        const data = await res.json();
        setSelectedEventId(data.event.id.toString());
        fetchAttendanceData();
      } else {
        const data = await res.json();
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete event
  const handleDeleteEvent = async (id) => {
    if (!confirm("Are you sure you want to delete this event? This will remove all records linked to it.")) return;
    try {
      const res = await fetch(`/api/attendance?action=event&id=${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        if (selectedEventId === id.toString()) {
          setSelectedEventId("");
        }
        fetchAttendanceData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete member
  const handleDeleteMember = async (id) => {
    if (!confirm("Are you sure you want to delete this member profile?")) return;
    try {
      const res = await fetch(`/api/attendance?action=member&id=${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchAttendanceData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Export Reports to CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Monthly Attendance Report\n";
    csvContent += "Month,Total Events,Present Count,Total Records,Percentage\n";
    reports.monthly.forEach((row) => {
      csvContent += `${row.month},${row.total_events},${row.present_count},${row.total_records},${row.attendance_percentage}%\n`;
    });

    csvContent += "\nYearly Attendance Report\n";
    csvContent += "Year,Total Events,Present Count,Total Records,Percentage\n";
    reports.yearly.forEach((row) => {
      csvContent += `${row.year},${row.total_events},${row.present_count},${row.total_records},${row.attendance_percentage}%\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Scout_Attendance_Report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col text-white pb-12 relative">
      <div className="absolute top-10 left-1/4 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl -z-10 pointer-events-none" />

      <NavBar user={currentUser} />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 mt-24">
        {/* Header Block */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-gradient">
              Church Attendance System
            </h1>
            <p className="text-slate-400 mt-1">
              Manage member profile registers, track attendance events, check in/out members, and build aggregations.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowEventModal(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-cyan-500 text-slate-950 font-bold text-sm hover:brightness-110 transition"
            >
              <FaCalendarPlus /> Create Event
            </button>
            <button
              onClick={() => setShowMemberModal(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-sm hover:brightness-110 transition"
            >
              <FaUserPlus /> Add Member
            </button>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-white/10 mb-6 gap-2">
          <button
            onClick={() => setActiveTab("checklist")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "checklist" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            Checklist Register
            {activeTab === "checklist" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
          <button
            onClick={() => setActiveTab("members")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "members" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            Members Directory
            {activeTab === "members" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
          <button
            onClick={() => setActiveTab("reports")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "reports" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            Attendance Reports
            {activeTab === "reports" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
        </div>

        {/* Page loading spinner */}
        {loading && activeTab !== "checklist" ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cyan-400"></div>
          </div>
        ) : (
          <div>
            {/* 1. Checklist Register Tab */}
            {activeTab === "checklist" && (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Event Select Sidebar */}
                <div className="glass rounded-3xl p-5 space-y-4">
                  <h3 className="text-md font-bold text-slate-300">Select Event</h3>
                  <select
                    value={selectedEventId}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    className="input-field cursor-pointer appearance-none bg-slate-900"
                  >
                    <option value="" disabled>Select an Event</option>
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {new Date(e.event_date).toLocaleDateString()} - {e.title} ({e.type})
                      </option>
                    ))}
                  </select>

                  <div className="space-y-2 mt-4 pt-4 border-t border-white/5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recent Events</p>
                    <div className="max-h-60 overflow-y-auto space-y-1">
                      {events.slice(0, 5).map((e) => (
                        <div key={e.id} className="flex justify-between items-center p-2 rounded-xl hover:bg-white/5 transition text-xs">
                          <span>{e.title}</span>
                          <button
                            onClick={() => handleDeleteEvent(e.id)}
                            className="text-red-500 hover:text-red-400 p-1"
                          >
                            <FaTrashAlt />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Member Check sheet */}
                <div className="lg:col-span-2 flex flex-col glass rounded-3xl p-6">
                  {selectedEventId ? (
                    <>
                      <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
                        <div>
                          <h2 className="text-lg font-bold text-white">Event Sheet Checklist</h2>
                          <p className="text-xs text-slate-400">Tap status circles to mark present/absent.</p>
                        </div>
                        <button
                          onClick={handleSubmitAttendance}
                          className="px-5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:brightness-110 transition text-sm shadow-lg shadow-cyan-500/10"
                        >
                          Submit Sheet
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto max-h-[450px] space-y-2">
                        {checklist.map((c) => {
                          const isPresent = c.status === "present";
                          return (
                            <div
                              key={c.memberId}
                              onClick={() => handleToggleChecklistStatus(c.memberId)}
                              className="flex items-center justify-between p-3.5 rounded-2xl border border-white/5 bg-slate-900/10 hover:bg-slate-900/40 transition duration-150 cursor-pointer"
                            >
                              <div>
                                <p className="font-semibold text-sm text-white">{c.full_name}</p>
                                <p className="text-xxs text-slate-400 capitalize">{c.church_service} | {c.status}</p>
                              </div>
                              <span
                                className={`h-6 w-6 rounded-full flex items-center justify-center border transition ${
                                  isPresent
                                    ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                                    : "bg-slate-900/60 border-white/15 text-transparent"
                                }`}
                              >
                                {isPresent && <FaUserCheck className="text-xs" />}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-12 text-slate-500">
                      <p className="text-sm">Please select or create an event to populate the checklist register.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. Members Directory Tab */}
            {activeTab === "members" && (
              <div className="space-y-6">
                {/* Search */}
                <div className="relative max-w-md">
                  <FaSearch className="absolute left-4 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search directory by name, service, team..."
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    className="input-field pl-12"
                  />
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((m) => (
                    <div key={m.id} className="glass rounded-3xl p-5 flex flex-col justify-between card-hover">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-white text-md">{m.full_name}</h3>
                            <p className="text-xs text-slate-400 mt-0.5">{m.phone_number || "No phone listed"}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xxs font-bold uppercase">
                            {m.team || "No Team"}
                          </span>
                        </div>
                        <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                          <p>⛪ <strong className="text-slate-400">Service:</strong> {m.church_service || "General"}</p>
                          <p>📝 <strong className="text-slate-400">Notes:</strong> {m.notes || "No notes available"}</p>
                          <p>📊 <strong className="text-slate-400">Total Check-ins:</strong> {m.total_attendance || 0}</p>
                          {m.last_attendance_date && (
                            <p>🕒 <strong className="text-slate-400">Last Seen:</strong> {new Date(m.last_attendance_date).toLocaleDateString()}</p>
                          )}
                        </div>
                      </div>
                      <div className="mt-6 flex justify-end gap-2 border-t border-white/5 pt-3">
                        <button
                          onClick={() => handleDeleteMember(m.id)}
                          className="px-3 py-1.5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Reports Tab */}
            {activeTab === "reports" && (
              <div className="space-y-8">
                <div className="flex justify-end">
                  <button
                    onClick={handleExportCSV}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-cyan-500 text-cyan-400 hover:bg-cyan-500 hover:text-slate-950 font-bold text-xs transition"
                  >
                    <FaFileDownload /> Export CSV Reports
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Monthly report card */}
                  <div className="glass rounded-3xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Monthly Report Data</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-white/10 text-slate-400 text-xs uppercase font-semibold">
                            <th className="pb-3">Month</th>
                            <th className="pb-3">Events Count</th>
                            <th className="pb-3">Attended</th>
                            <th className="pb-3">Percentage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reports.monthly.map((row) => (
                            <tr key={row.month} className="border-b border-white/5 text-sm">
                              <td className="py-3 font-medium">{row.month}</td>
                              <td className="py-3">{row.total_events}</td>
                              <td className="py-3">{row.present_count}/{row.total_records}</td>
                              <td className="py-3 font-bold text-cyan-400">{row.attendance_percentage}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Yearly report card */}
                  <div className="glass rounded-3xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Yearly Report Data</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-white/10 text-slate-400 text-xs uppercase font-semibold">
                            <th className="pb-3">Year</th>
                            <th className="pb-3">Events Count</th>
                            <th className="pb-3">Attended</th>
                            <th className="pb-3">Percentage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reports.yearly.map((row) => (
                            <tr key={row.year} className="border-b border-white/5 text-sm">
                              <td className="py-3 font-medium">{row.year}</td>
                              <td className="py-3">{row.total_events}</td>
                              <td className="py-3">{row.present_count}/{row.total_records}</td>
                              <td className="py-3 font-bold text-cyan-400">{row.attendance_percentage}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Member Creation Modal */}
      {showMemberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="glass rounded-3xl p-6 max-w-sm w-full bg-[#0a0a0f] border border-white/15 animate-scale-in text-white">
            <h3 className="text-xl font-bold mb-4 text-gradient">Add New Member</h3>
            <form onSubmit={handleCreateMember} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="Mina Magdy"
                  value={newMember.full_name}
                  onChange={(e) => setNewMember({ ...newMember, full_name: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="01234567890"
                    value={newMember.phone_number}
                    onChange={(e) => setNewMember({ ...newMember, phone_number: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">Team</label>
                  <input
                    type="text"
                    placeholder="Alpha"
                    value={newMember.team}
                    onChange={(e) => setNewMember({ ...newMember, team: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Church Service</label>
                <input
                  type="text"
                  placeholder="Youth Meeting"
                  value={newMember.church_service}
                  onChange={(e) => setNewMember({ ...newMember, church_service: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Notes</label>
                <textarea
                  placeholder="Additional profile information..."
                  value={newMember.notes}
                  onChange={(e) => setNewMember({ ...newMember, notes: e.target.value })}
                  className="input-field h-16 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="flex-1 py-2 rounded-xl border border-white/15 text-sm hover:bg-white/5 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:brightness-110 transition text-sm"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Creation Modal */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="glass rounded-3xl p-6 max-w-sm w-full bg-[#0a0a0f] border border-white/15 animate-scale-in text-white">
            <h3 className="text-xl font-bold mb-4 text-gradient">Create Event</h3>
            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Event Title</label>
                <input
                  type="text"
                  placeholder="Friday Mass"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Event Date</label>
                <input
                  type="date"
                  value={newEvent.event_date}
                  onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Event Type</label>
                <select
                  value={newEvent.type}
                  onChange={(e) => setNewEvent({ ...newEvent, type: e.target.value })}
                  className="input-field cursor-pointer bg-slate-900"
                >
                  <option value="Service">Service</option>
                  <option value="Meeting">Meeting</option>
                  <option value="Trip">Trip</option>
                  <option value="Camp">Camp</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="flex-1 py-2 rounded-xl border border-white/15 text-sm hover:bg-white/5 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:brightness-110 transition text-sm"
                >
                  Create Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
