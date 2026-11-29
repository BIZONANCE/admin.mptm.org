"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  HeartHandshake,
  RefreshCw,
  Search,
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
  Globe,
  RotateCcw,
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { MatrimonialProfileItem } from "../../types";
import { formatDateToDDMMYYYY } from "../../utils/formatters";
import { getApiUrl, getMainSiteUrl } from "../../utils/config";

type Language = "mr" | "en";

export default function ManageMatrimonialPage() {
  const router = useRouter();
  const API_URL = getApiUrl();
  const MAIN_SITE_URL = getMainSiteUrl();

  const [lang, setLang] = useState<Language>("mr");
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(true);
  const [profiles, setProfiles] = useState<MatrimonialProfileItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Global search + Per-column filters
  const [globalSearch, setGlobalSearch] = useState<string>("");
  const [colFilters, setColFilters] = useState({
    date: "",
    candidateName: "",
    mobileNo: "",
    age: "",
    gender: "ALL",
    state: "",
    city: "",
    address: "",
    status: "ALL",
  });

  // Modal states
  const [viewingProfile, setViewingProfile] = useState<MatrimonialProfileItem | null>(null);
  const [viewingBiodataProfile, setViewingBiodataProfile] = useState<MatrimonialProfileItem | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<MatrimonialProfileItem | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("mptm_matrimonial_lang") as Language;
      if (savedLang === "mr" || savedLang === "en") {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleToggleLang = (newLang: Language) => {
    setLang(newLang);
    try {
      localStorage.setItem("mptm_matrimonial_lang", newLang);
    } catch {
      // ignore
    }
  };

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
        text: err?.message || (lang === "mr" ? "माहिती लोड करताना त्रुटी आली." : "Failed to load matrimonial profiles."),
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
      setFeedbackMsg({
        type: "success",
        text:
          lang === "mr"
            ? `स्थिती अद्यतनित केली: ${getStatusLabel(newStatus)}`
            : `Profile status updated to ${getStatusLabel(newStatus)}.`,
      });
    } catch (err: any) {
      setFeedbackMsg({
        type: "error",
        text: err?.message || (lang === "mr" ? "स्थिती बदलताना त्रुटी आली." : "Failed to update status."),
      });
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
        text:
          lang === "mr"
            ? `"${deletingProfile.candidateName}" यांची नोंदणी हटवण्यात आली.`
            : `Deleted profile for "${deletingProfile.candidateName}".`,
      });
    } catch (err: any) {
      setFeedbackMsg({
        type: "error",
        text: err?.message || (lang === "mr" ? "नोंदणी हटवताना त्रुटी आली." : "Failed to delete profile."),
      });
    } finally {
      setDeletingProfile(null);
    }
  };

  const hasActiveFilters = useMemo(() => {
    return (
      globalSearch.trim() !== "" ||
      colFilters.date.trim() !== "" ||
      colFilters.candidateName.trim() !== "" ||
      colFilters.mobileNo.trim() !== "" ||
      colFilters.age.trim() !== "" ||
      colFilters.gender !== "ALL" ||
      colFilters.state.trim() !== "" ||
      colFilters.city.trim() !== "" ||
      colFilters.address.trim() !== "" ||
      colFilters.status !== "ALL"
    );
  }, [globalSearch, colFilters]);

  const clearAllFilters = () => {
    setGlobalSearch("");
    setColFilters({
      date: "",
      candidateName: "",
      mobileNo: "",
      age: "",
      gender: "ALL",
      state: "",
      city: "",
      address: "",
      status: "ALL",
    });
  };

  const filteredProfiles = useMemo(() => {
    const gq = globalSearch.trim().toLowerCase();
    const fDate = colFilters.date.trim().toLowerCase();
    const fName = colFilters.candidateName.trim().toLowerCase();
    const fMobile = colFilters.mobileNo.trim().toLowerCase();
    const fAge = colFilters.age.trim().toLowerCase();
    const fState = colFilters.state.trim().toLowerCase();
    const fCity = colFilters.city.trim().toLowerCase();
    const fAddress = colFilters.address.trim().toLowerCase();

    return profiles.filter((p) => {
      const formattedDate = formatDateToDDMMYYYY(p.createdAt).toLowerCase();

      if (colFilters.gender !== "ALL" && p.gender !== colFilters.gender) return false;
      if (colFilters.status !== "ALL" && p.status !== colFilters.status) return false;

      if (fDate && !formattedDate.includes(fDate)) return false;
      if (fName && !p.candidateName.toLowerCase().includes(fName)) return false;
      if (fMobile && !p.mobileNo.toLowerCase().includes(fMobile)) return false;
      if (fAge && !String(p.age).includes(fAge)) return false;
      if (fState && !p.state.toLowerCase().includes(fState)) return false;
      if (fCity && !p.city.toLowerCase().includes(fCity)) return false;
      if (fAddress && !p.address.toLowerCase().includes(fAddress)) return false;

      if (gq) {
        const matchesGlobal =
          p.candidateName.toLowerCase().includes(gq) ||
          p.mobileNo.toLowerCase().includes(gq) ||
          String(p.age).includes(gq) ||
          p.city.toLowerCase().includes(gq) ||
          p.state.toLowerCase().includes(gq) ||
          p.address.toLowerCase().includes(gq) ||
          formattedDate.includes(gq);
        if (!matchesGlobal) return false;
      }

      return true;
    });
  }, [profiles, globalSearch, colFilters]);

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

  const getStatusLabel = (status: string) => {
    if (lang === "mr") {
      switch (status) {
        case "APPROVED":
          return "मंजूर";
        case "MATCHED":
          return "जुळलेले";
        case "REJECTED":
          return "नाकारलेले";
        default:
          return "प्रलंबित";
      }
    }
    switch (status) {
      case "APPROVED":
        return "Approved";
      case "MATCHED":
        return "Matched";
      case "REJECTED":
        return "Rejected";
      default:
        return "Pending";
    }
  };

  const getGenderLabel = (gender: string) => {
    if (lang === "mr") {
      return gender === "MALE" ? "पुरुष / वर" : "स्त्री / वधू";
    }
    return gender === "MALE" ? "Male" : "Female";
  };

  const colInputClass =
    "w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-[11px] font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500";

  if (!isSuperAdmin) return null;

  return (
    <DashboardLayout>
      {/* Page Title & Toolbar */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <HeartHandshake className="w-7 h-7 text-pink-700" />
            <span>{lang === "mr" ? "विवाह परिचय यादी" : "Matrimonial Profiles"}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === "mr"
              ? "महाराष्ट्र प्रांतिक तैलिक महासभा - उमेदवारांची माहिती, फोटो व बायोडाटा व्यवस्थापन"
              : "Maharashtra Prantik Tailik Mahasabha - Review candidate profiles, photos, and PDF biodatas"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto">
          {/* Marathi / English Language Toggle */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => handleToggleLang("mr")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                lang === "mr"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>मराठी</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleLang("en")}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                lang === "en"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>English</span>
            </button>
          </div>

          <a
            href={`${MAIN_SITE_URL}/matrimonial`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-2"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{lang === "mr" ? "विवाह परिचय फॉर्म" : "Open Matrimonial Form"}</span>
          </a>

          <button
            type="button"
            onClick={fetchProfiles}
            disabled={isLoading}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>{lang === "mr" ? "रिफ्रेश" : "Refresh"}</span>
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
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-bold text-slate-500">
            {lang === "mr" ? "एकूण नोंदणी" : "Total Profiles"}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-bold text-amber-600">
            {lang === "mr" ? "प्रलंबित" : "Pending"}
          </div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-bold text-emerald-600">
            {lang === "mr" ? "मंजूर" : "Approved"}
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.approved}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-bold text-blue-600">
            {lang === "mr" ? "पुरुष / वर" : "Male"}
          </div>
          <div className="text-2xl font-extrabold text-blue-700 mt-1">{stats.male}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-bold text-pink-600">
            {lang === "mr" ? "स्त्री / वधू" : "Female"}
          </div>
          <div className="text-2xl font-extrabold text-pink-700 mt-1">{stats.female}</div>
        </div>
      </div>

      {/* Global Search Bar & Count */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 mb-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={
              lang === "mr"
                ? "नाव, मोबाईल, वय, शहर, राज्य किंवा पत्ता शोधा..."
                : "Search by name, mobile, age, city, state, or address..."
            }
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === "mr" ? "फिल्टर काढा" : "Clear Filters"}</span>
            </button>
          )}
          <span className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold">
            {filteredProfiles.length} {lang === "mr" ? "नोंदणी" : "Profiles"}
          </span>
        </div>
      </div>

      {/* Single-Row Table with Per-Column Filters Below Titles */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {/* Row 1: Column Titles */}
              <tr className="bg-[#EBF1FA] text-slate-700 text-xs font-semibold border-b border-slate-200 whitespace-nowrap">
                <th className="py-2.5 px-2.5 text-center">{lang === "mr" ? "अ.क्र." : "#"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "दिनांक" : "Date"}</th>
                <th className="py-2.5 px-3 text-center">{lang === "mr" ? "फोटो" : "Photo"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "उमेदवाराचे नाव" : "Candidate Name"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "मोबाईल क्र." : "Mobile No."}</th>
                <th className="py-2.5 px-3 text-center">{lang === "mr" ? "वय" : "Age"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "लिंग" : "Gender"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "राज्य" : "State"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "शहर" : "City"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "पत्ता" : "Address"}</th>
                <th className="py-2.5 px-3 text-center">{lang === "mr" ? "बायोडाटा" : "Biodata"}</th>
                <th className="py-2.5 px-3 text-left">{lang === "mr" ? "स्थिती" : "Status"}</th>
                <th className="py-2.5 px-3 text-right">{lang === "mr" ? "कृती" : "Actions"}</th>
              </tr>

              {/* Row 2: Per-Column Search & Filter Inputs Below Each Title */}
              <tr className="bg-slate-50 border-b border-slate-200 whitespace-nowrap">
                <th className="py-2 px-2 text-center text-[11px] font-medium text-slate-400">—</th>
                <th className="py-2 px-2 min-w-[100px]">
                  <input
                    type="text"
                    value={colFilters.date}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, date: e.target.value }))}
                    placeholder={lang === "mr" ? "दिनांक..." : "Date..."}
                    className={colInputClass}
                  />
                </th>
                <th className="py-2 px-2 text-center text-[11px] font-medium text-slate-400">—</th>
                <th className="py-2 px-2 min-w-[140px]">
                  <input
                    type="text"
                    value={colFilters.candidateName}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, candidateName: e.target.value }))}
                    placeholder={lang === "mr" ? "नाव शोधा..." : "Search name..."}
                    className={colInputClass}
                  />
                </th>
                <th className="py-2 px-2 min-w-[115px]">
                  <input
                    type="text"
                    value={colFilters.mobileNo}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, mobileNo: e.target.value }))}
                    placeholder={lang === "mr" ? "मोबाईल..." : "Mobile..."}
                    className={colInputClass}
                  />
                </th>
                <th className="py-2 px-2 min-w-[70px]">
                  <input
                    type="text"
                    value={colFilters.age}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, age: e.target.value }))}
                    placeholder={lang === "mr" ? "वय..." : "Age..."}
                    className={`${colInputClass} text-center`}
                  />
                </th>
                <th className="py-2 px-2 min-w-[105px]">
                  <select
                    value={colFilters.gender}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, gender: e.target.value }))}
                    className={`${colInputClass} cursor-pointer`}
                  >
                    <option value="ALL">{lang === "mr" ? "सर्व" : "All"}</option>
                    <option value="MALE">{lang === "mr" ? "पुरुष / वर" : "Male"}</option>
                    <option value="FEMALE">{lang === "mr" ? "स्त्री / वधू" : "Female"}</option>
                  </select>
                </th>
                <th className="py-2 px-2 min-w-[110px]">
                  <input
                    type="text"
                    value={colFilters.state}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, state: e.target.value }))}
                    placeholder={lang === "mr" ? "राज्य..." : "State..."}
                    className={colInputClass}
                  />
                </th>
                <th className="py-2 px-2 min-w-[110px]">
                  <input
                    type="text"
                    value={colFilters.city}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder={lang === "mr" ? "शहर..." : "City..."}
                    className={colInputClass}
                  />
                </th>
                <th className="py-2 px-2 min-w-[150px]">
                  <input
                    type="text"
                    value={colFilters.address}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder={lang === "mr" ? "पत्ता शोधा..." : "Address..."}
                    className={colInputClass}
                  />
                </th>
                <th className="py-2 px-2 text-center text-[11px] font-medium text-slate-400">—</th>
                <th className="py-2 px-2 min-w-[115px]">
                  <select
                    value={colFilters.status}
                    onChange={(e) => setColFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className={`${colInputClass} cursor-pointer`}
                  >
                    <option value="ALL">{lang === "mr" ? "सर्व" : "All"}</option>
                    <option value="PENDING">{lang === "mr" ? "प्रलंबित" : "Pending"}</option>
                    <option value="APPROVED">{lang === "mr" ? "मंजूर" : "Approved"}</option>
                    <option value="MATCHED">{lang === "mr" ? "जुळलेले" : "Matched"}</option>
                    <option value="REJECTED">{lang === "mr" ? "नाकारलेले" : "Rejected"}</option>
                  </select>
                </th>
                <th className="py-2 px-2 text-right">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-2 py-1 text-[11px] font-bold text-amber-700 hover:text-amber-900 bg-amber-50 rounded border border-amber-200 cursor-pointer"
                    >
                      {lang === "mr" ? "रीसेट" : "Reset"}
                    </button>
                  )}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={13} className="py-3.5 px-4">
                      <div className="h-4 bg-slate-100 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-500 text-sm font-medium">
                    {lang === "mr"
                      ? "कोणतीही विवाह परिचय नोंदणी आढळली नाही."
                      : "No matrimonial profiles found matching your filters."}
                  </td>
                </tr>
              ) : (
                filteredProfiles.map((profile, idx) => (
                  <tr key={profile.id} className="hover:bg-slate-50/70 transition whitespace-nowrap">
                    <td className="py-2.5 px-2.5 text-center font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 font-medium">
                      {formatDateToDDMMYYYY(profile.createdAt)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <img
                        src={resolveUploadUrl(profile.photoUrl)}
                        alt={profile.candidateName}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 mx-auto bg-slate-100"
                      />
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {profile.candidateName}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-700">
                      {profile.mobileNo}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-800">
                      {profile.age} {lang === "mr" ? "वर्षे" : "yrs"}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          profile.gender === "MALE"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-pink-50 text-pink-700"
                        }`}
                      >
                        {getGenderLabel(profile.gender)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 font-medium">
                      {profile.state}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-semibold">
                      {profile.city}
                    </td>
                    <td
                      className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate"
                      title={profile.address}
                    >
                      {profile.address}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => setViewingBiodataProfile(profile)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg font-bold text-[11px] transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{lang === "mr" ? "बायोडाटा पहा" : "View Pdf"}</span>
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={profile.status}
                        disabled={updatingStatusId === profile.id}
                        onChange={(e) => handleStatusChange(profile.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold focus:outline-none cursor-pointer ${getStatusBadgeClass(
                          profile.status
                        )}`}
                      >
                        <option value="PENDING">{lang === "mr" ? "प्रलंबित" : "Pending"}</option>
                        <option value="APPROVED">{lang === "mr" ? "मंजूर" : "Approved"}</option>
                        <option value="MATCHED">{lang === "mr" ? "जुळलेले" : "Matched"}</option>
                        <option value="REJECTED">{lang === "mr" ? "नाकारलेले" : "Rejected"}</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingProfile(profile)}
                          title={lang === "mr" ? "संपूर्ण माहिती पहा" : "View details"}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingProfile(profile)}
                          title={lang === "mr" ? "नोंदणी हटवा" : "Delete profile"}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Profile Detail Modal */}
      {viewingProfile && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <User className="w-4 h-4 text-pink-400" />
                <span>{lang === "mr" ? "उमेदवाराची संपूर्ण माहिती" : "Candidate Profile Details"}</span>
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
                      {lang === "mr" ? "वय:" : "Age:"} {viewingProfile.age} {lang === "mr" ? "वर्षे" : "yrs"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${
                        viewingProfile.gender === "MALE"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-pink-50 text-pink-700"
                      }`}
                    >
                      {getGenderLabel(viewingProfile.gender)}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md border text-xs font-bold ${getStatusBadgeClass(
                        viewingProfile.status
                      )}`}
                    >
                      {getStatusLabel(viewingProfile.status)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-bold block">
                    {lang === "mr" ? "मोबाईल क्रमांक" : "Mobile Number"}
                  </span>
                  <span className="text-slate-900 font-bold flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-slate-500" />
                    {viewingProfile.mobileNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">
                    {lang === "mr" ? "नोंदणी दिनांक" : "Submitted On"}
                  </span>
                  <span className="text-slate-900 font-bold flex items-center gap-1.5 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    {formatDateToDDMMYYYY(viewingProfile.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">
                    {lang === "mr" ? "शहर" : "City"}
                  </span>
                  <span className="text-slate-900 font-bold mt-0.5 block">{viewingProfile.city}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block">
                    {lang === "mr" ? "राज्य" : "State"}
                  </span>
                  <span className="text-slate-900 font-bold mt-0.5 block">{viewingProfile.state}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 font-bold block">
                    {lang === "mr" ? "परिसर / संपूर्ण पत्ता" : "Area / Full Address"}
                  </span>
                  <span className="text-slate-800 font-medium flex items-start gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    {viewingProfile.address}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewingBiodataProfile(viewingProfile);
                      setViewingProfile(null);
                    }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{lang === "mr" ? "बायोडाटा पहा" : "View Biodata"}</span>
                  </button>

                  <a
                    href={resolveUploadUrl(viewingProfile.biodataUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={viewingProfile.biodataName || "biodata.pdf"}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>{lang === "mr" ? "डाउनलोड" : "Download"}</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDeletingProfile(viewingProfile);
                    setViewingProfile(null);
                  }}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{lang === "mr" ? "हटवा" : "Delete"}</span>
                </button>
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
                  {lang === "mr" ? "बायोडाटा:" : "Biodata:"} {viewingBiodataProfile.candidateName} ({viewingBiodataProfile.biodataName || "biodata.pdf"})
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
                  <span>{lang === "mr" ? "उघडा" : "Open"}</span>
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
                title="Candidate Biodata"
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
            <h3 className="text-lg font-extrabold text-slate-900">
              {lang === "mr" ? "विवाह परिचय नोंदणी हटवायची का?" : "Delete Matrimonial Profile?"}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {lang === "mr" ? (
                <>
                  तुम्हाला खात्री आहे का की तुम्ही{" "}
                  <strong className="text-slate-900">{deletingProfile.candidateName}</strong> यांची नोंदणी हटवू इच्छिता? यामुळे त्यांची माहिती, बायोडाटा व फोटो कायमस्वरूपी हटवला जाईल.
                </>
              ) : (
                <>
                  Are you sure you want to delete the matrimonial profile for{" "}
                  <strong className="text-slate-900">{deletingProfile.candidateName}</strong>? This will permanently remove their record, biodata, and photo.
                </>
              )}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProfile(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                {lang === "mr" ? "रद्द करा" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleDeleteProfile}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {lang === "mr" ? "नोंदणी हटवा" : "Delete Profile"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
