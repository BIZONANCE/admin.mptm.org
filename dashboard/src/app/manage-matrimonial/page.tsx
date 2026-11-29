"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  HeartHandshake,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Eye,
  FileText,
  Phone,
  MapPin,
  Calendar,
  X,
  Download,
  ExternalLink,
  User,
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { MatrimonialProfileItem } from "../../types";
import { formatDateToDDMMYYYY } from "../../utils/formatters";
import { getApiUrl, getMainSiteUrl } from "../../utils/config";

export default function ManageMatrimonialPage() {
  const router = useRouter();
  const API_URL = getApiUrl();
  const MAIN_SITE_URL = getMainSiteUrl();

  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(true);
  const [profiles, setProfiles] = useState<MatrimonialProfileItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [genderFilter, setGenderFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Modal states
  const [viewingProfile, setViewingProfile] = useState<MatrimonialProfileItem | null>(null);
  const [viewingBiodataProfile, setViewingBiodataProfile] = useState<MatrimonialProfileItem | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<MatrimonialProfileItem | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // Super Admin Access Check
  useEffect(() => {
    if (typeof window !== "undefined") {
      const role = localStorage.getItem("mptm_admin_role");
      const username = localStorage.getItem("mptm_admin_username");
      const isSuper =
        role === "SUPER_ADMIN" ||
        username === "mptmamravati.org" ||
        username === "admin@mptmamravati.org" ||
        username === "mptmamravati@gmail.com";
      setIsSuperAdmin(isSuper);
      if (!isSuper) {
        router.replace("/memberregistration");
      }
    }
  }, [router]);

  const resolveUploadUrl = (urlPath?: string | null) => {
    if (!urlPath) return "";
    if (urlPath.startsWith("http://") || urlPath.startsWith("https://") || urlPath.startsWith("data:")) {
      return urlPath;
    }
    return `${API_URL}${urlPath.startsWith("/") ? "" : "/"}${urlPath}`;
  };

  const fetchProfiles = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/matrimonial/profiles`);
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        setProfiles(data.data);
      } else {
        throw new Error(data.error || "Failed to fetch matrimonial profiles");
      }
    } catch (err: any) {
      console.error("Fetch matrimonial profiles error:", err);
      setFeedbackMsg({
        type: "error",
        text: err?.message || "Failed to load matrimonial profiles.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, [API_URL]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    setUpdatingStatusId(id);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`${API_URL}/api/matrimonial/profiles/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update status");
      }
      setProfiles((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: newStatus } : p))
      );
      if (viewingProfile?.id === id) {
        setViewingProfile((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      setFeedbackMsg({ type: "success", text: `Profile status updated to ${newStatus}.` });
    } catch (err: any) {
      setFeedbackMsg({ type: "error", text: err?.message || "Failed to update status." });
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDeleteProfile = async () => {
    if (!deletingProfile) return;
    const id = deletingProfile.id;
    try {
      const res = await fetch(`${API_URL}/api/matrimonial/profiles/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete profile");
      }
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      if (viewingProfile?.id === id) setViewingProfile(null);
      if (viewingBiodataProfile?.id === id) setViewingBiodataProfile(null);
      setFeedbackMsg({
        type: "success",
        text: `Deleted profile for "${deletingProfile.candidateName}".`,
      });
    } catch (err: any) {
      setFeedbackMsg({ type: "error", text: err?.message || "Failed to delete profile." });
    } finally {
      setDeletingProfile(null);
    }
  };

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((p) => {
      const matchesGender = genderFilter === "ALL" || p.gender === genderFilter;
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      if (!matchesGender || !matchesStatus) return false;
      if (!q) return true;
      return (
        p.candidateName.toLowerCase().includes(q) ||
        p.mobileNo.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
      );
    });
  }, [profiles, searchQuery, genderFilter, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: profiles.length,
      pending: profiles.filter((p) => p.status === "PENDING").length,
      approved: profiles.filter((p) => p.status === "APPROVED").length,
      male: profiles.filter((p) => p.gender === "MALE").length,
      female: profiles.filter((p) => p.gender === "FEMALE").length,
    };
  }, [profiles]);

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "MATCHED":
        return "bg-pink-50 text-pink-700 border-pink-200";
      case "REJECTED":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-amber-50 text-amber-700 border-amber-200";
    }
  };

  if (!isSuperAdmin) return null;

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <HeartHandshake className="w-7 h-7 text-pink-700" />
            <span>विवाह परिचय (Matrimonial Profiles)</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Review submitted candidate profiles, view photos & PDF biodatas, and manage verification status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href={`${MAIN_SITE_URL}/matrimonial`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-2"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Public Form</span>
          </a>
          <button
            onClick={fetchProfiles}
            disabled={isLoading}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`mb-5 p-3.5 rounded-xl border flex items-center justify-between text-xs font-bold ${
            feedbackMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="p-1 hover:opacity-70 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Profiles</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold text-amber-600 uppercase">Pending</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold text-emerald-600 uppercase">Approved</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.approved}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-600 uppercase">Male (वर)</div>
          <div className="text-2xl font-extrabold text-blue-700 mt-1">{stats.male}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold text-pink-600 uppercase">Female (वधू)</div>
          <div className="text-2xl font-extrabold text-pink-700 mt-1">{stats.female}</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by candidate name, mobile, city, state, address..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-500/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Genders</option>
            <option value="MALE">Male (वर)</option>
            <option value="FEMALE">Female (वधू)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="MATCHED">Matched</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {/* Profiles Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 text-sm font-medium flex flex-col items-center gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-pink-600" />
            <span>Loading matrimonial profiles...</span>
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm font-medium">
            No matrimonial profiles found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">#</th>
                  <th className="py-3.5 px-4">Candidate</th>
                  <th className="py-3.5 px-4">Age / Gender</th>
                  <th className="py-3.5 px-4">Mobile No.</th>
                  <th className="py-3.5 px-4">City & State</th>
                  <th className="py-3.5 px-4">Biodata (PDF)</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProfiles.map((profile, idx) => (
                  <tr key={profile.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveUploadUrl(profile.photoUrl)}
                          alt={profile.candidateName}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{profile.candidateName}</div>
                          <div className="text-[11px] text-slate-400">
                            {formatDateToDDMMYYYY(profile.createdAt)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{profile.age} yrs</div>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          profile.gender === "MALE"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-pink-50 text-pink-700"
                        }`}
                      >
                        {profile.gender === "MALE" ? "Male (वर)" : "Female (वधू)"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                      {profile.mobileNo}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{profile.city}</div>
                      <div className="text-[11px] text-slate-500">{profile.state}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setViewingBiodataProfile(profile)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg font-bold text-[11px] transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View PDF</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={profile.status}
                        disabled={updatingStatusId === profile.id}
                        onChange={(e) => handleStatusChange(profile.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold focus:outline-none cursor-pointer ${getStatusBadgeClass(
                          profile.status
                        )}`}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="MATCHED">MATCHED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingProfile(profile)}
                          title="View Details"
                          className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProfile(profile)}
                          title="Delete Profile"
                          className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Profile Detail Modal */}
      {viewingProfile && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <User className="w-4 h-4 text-pink-400" />
                <span>Candidate Profile Details</span>
              </div>
              <button
                onClick={() => setViewingProfile(null)}
                className="p-1 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center gap-4">
                <img
                  src={resolveUploadUrl(viewingProfile.photoUrl)}
                  alt={viewingProfile.candidateName}
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-pink-200 shadow-sm bg-slate-100"
                />
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {viewingProfile.candidateName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-md text-xs font-bold">
                      Age: {viewingProfile.age} yrs
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                        viewingProfile.gender === "MALE"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-pink-50 text-pink-700"
                      }`}
                    >
                      {viewingProfile.gender === "MALE" ? "Male (वर)" : "Female (वधू)"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md border text-xs font-bold ${getStatusBadgeClass(
                        viewingProfile.status
                      )}`}
                    >
                      {viewingProfile.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-bold block">Mobile Number</span>
                  <span className="text-slate-900 font-bold flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                    {viewingProfile.mobileNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">Submitted On</span>
                  <span className="text-slate-900 font-bold flex items-center gap-1.5 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    {formatDateToDDMMYYYY(viewingProfile.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">City</span>
                  <span className="text-slate-900 font-bold mt-0.5 block">{viewingProfile.city}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">State</span>
                  <span className="text-slate-900 font-bold mt-0.5 block">{viewingProfile.state}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 font-bold block">Area / Full Address</span>
                  <span className="text-slate-800 font-medium flex items-start gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    {viewingProfile.address}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewingBiodataProfile(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>View Biodata PDF</span>
                </button>

                <a
                  href={resolveUploadUrl(viewingProfile.biodataUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={viewingProfile.biodataName || "biodata.pdf"}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View PDF Biodata Modal */}
      {viewingBiodataProfile && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-sm font-bold truncate">
                <FileText className="w-4 h-4 text-red-400 shrink-0" />
                <span className="truncate">
                  Biodata: {viewingBiodataProfile.candidateName} ({viewingBiodataProfile.biodataName || "biodata.pdf"})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={resolveUploadUrl(viewingBiodataProfile.biodataUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open</span>
                </a>
                <button
                  onClick={() => setViewingBiodataProfile(null)}
                  className="p-1.5 hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100">
              <iframe
                src={resolveUploadUrl(viewingBiodataProfile.biodataUrl)}
                title="Candidate Biodata PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProfile && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">Delete Matrimonial Profile?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to delete the matrimonial profile for{" "}
              <strong className="text-slate-900">{deletingProfile.candidateName}</strong>? This will permanently remove their record, PDF biodata, and photo.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProfile(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteProfile}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
