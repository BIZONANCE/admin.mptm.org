"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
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
  Globe,
  RotateCcw,
  Image as ImageIcon,
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { MatrimonialProfileItem } from "../../types";
import { formatDateToDDMMYYYY } from "../../utils/formatters";
import { getApiUrl, getMainSiteUrl } from "../../utils/config";

type Language = "mr" | "en";
type FilterableColumn =
  | "date"
  | "candidateName"
  | "mobileNo"
  | "dob"
  | "gender"
  | "maritalStatus"
  | "state"
  | "city"
  | "address"
  | "status";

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
    dob: "",
    gender: "ALL",
    maritalStatus: "ALL",
    state: "",
    city: "",
    address: "",
    status: "ALL",
  });

  // Track which column search/filter boxes are open
  const [openColFilters, setOpenColFilters] = useState<Record<FilterableColumn, boolean>>({
    date: false,
    candidateName: false,
    mobileNo: false,
    dob: false,
    gender: false,
    maritalStatus: false,
    state: false,
    city: false,
    address: false,
    status: false,
  });

  // Modal states
  const [viewingProfile, setViewingProfile] = useState<MatrimonialProfileItem | null>(null);
  const [viewingBiodataProfile, setViewingBiodataProfile] = useState<MatrimonialProfileItem | null>(null);
  const [viewingImageProfile, setViewingImageProfile] = useState<MatrimonialProfileItem | null>(null);
  const [deletingProfile, setDeletingProfile] = useState<MatrimonialProfileItem | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const triggerBlobDownload = async (fileUrl: string, downloadFileName: string) => {
    try {
      const response = await fetch(fileUrl);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = downloadFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = downloadFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadBiodata = async (profile: MatrimonialProfileItem) => {
    const pdfUrl = resolveUploadUrl(profile.biodataUrl);
    const photoUrl = resolveUploadUrl(profile.photoUrl);
    if (!pdfUrl && !photoUrl) return;

    const baseName =
      profile.candidateName
        .trim()
        .replace(/[\\/:*?"<>|]+/g, "")
        .replace(/\s+/g, "_") || "Candidate";

    setDownloadingId(profile.id);
    try {
      if (pdfUrl) {
        await triggerBlobDownload(pdfUrl, `${baseName}.pdf`);
      }
      if (photoUrl) {
        // Small delay so the browser does not suppress the second consecutive download
        await new Promise((resolve) => setTimeout(resolve, 350));
        const extMatch = photoUrl.split("?")[0].match(/\.([a-zA-Z0-9]+)$/);
        const imgExt = extMatch ? extMatch[1].toLowerCase() : "jpg";
        await triggerBlobDownload(photoUrl, `${baseName}.${imgExt}`);
      }
    } finally {
      setDownloadingId(null);
    }
  };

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

  const formatTimeFromIso = (isoStr?: string) => {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return "";
      return d.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return "";
    }
  };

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

  const toggleColumnFilter = (col: FilterableColumn) => {
    setOpenColFilters((prev) => ({ ...prev, [col]: !prev[col] }));
  };

  const isColumnFilterActive = (col: FilterableColumn) => {
    if (col === "gender") return colFilters.gender !== "ALL";
    if (col === "maritalStatus") return colFilters.maritalStatus !== "ALL";
    if (col === "status") return colFilters.status !== "ALL";
    return colFilters[col].trim() !== "";
  };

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
      colFilters.dob.trim() !== "" ||
      colFilters.gender !== "ALL" ||
      colFilters.maritalStatus !== "ALL" ||
      colFilters.state.trim() !== "" ||
      colFilters.city.trim() !== "" ||
      colFilters.address.trim() !== "" ||
      colFilters.status !== "ALL"
    );
  }, [globalSearch, colFilters]);

  const anyFilterBoxOpen = useMemo(() => {
    return Object.entries(openColFilters).some(
      ([col, isOpen]) => isOpen || isColumnFilterActive(col as FilterableColumn)
    );
  }, [openColFilters, colFilters]);

  const clearAllFilters = () => {
    setGlobalSearch("");
    setColFilters({
      date: "",
      candidateName: "",
      mobileNo: "",
      dob: "",
      gender: "ALL",
      maritalStatus: "ALL",
      state: "",
      city: "",
      address: "",
      status: "ALL",
    });
    setOpenColFilters({
      date: false,
      candidateName: false,
      mobileNo: false,
      dob: false,
      gender: false,
      maritalStatus: false,
      state: false,
      city: false,
      address: false,
      status: false,
    });
  };

  const getMaritalStatusLabel = (maritalStatus?: string | null) => {
    const val = String(maritalStatus || "UNMARRIED").toUpperCase();
    if (lang === "mr") {
      return val === "DIVORCED" ? "विभक्त" : "अविवाहित";
    }
    return val === "DIVORCED" ? "Divorced" : "Unmarried";
  };

  const formatDobDisplay = (profile: MatrimonialProfileItem) => {
    if (profile.dob && profile.dob.trim()) return profile.dob.trim();
    if (profile.age) return `${profile.age} ${lang === "mr" ? "वर्षे" : "yrs"}`;
    return "-";
  };

  const filteredProfiles = useMemo(() => {
    const gq = globalSearch.trim().toLowerCase();
    const fDate = colFilters.date.trim().toLowerCase();
    const fName = colFilters.candidateName.trim().toLowerCase();
    const fMobile = colFilters.mobileNo.trim().toLowerCase();
    const rawDobFilter = colFilters.dob.trim();
    const fDob = /^\d{4}-\d{2}-\d{2}$/.test(rawDobFilter)
      ? rawDobFilter.split("-").reverse().join("/").toLowerCase()
      : rawDobFilter.toLowerCase();
    const fState = colFilters.state.trim().toLowerCase();
    const fCity = colFilters.city.trim().toLowerCase();
    const fAddress = colFilters.address.trim().toLowerCase();

    return profiles.filter((p) => {
      const formattedDate = formatDateToDDMMYYYY(p.createdAt).toLowerCase();
      const dobText = formatDobDisplay(p).toLowerCase();
      const pMarital = String(p.maritalStatus || "UNMARRIED").toUpperCase();

      if (colFilters.gender !== "ALL" && p.gender !== colFilters.gender) return false;
      if (colFilters.maritalStatus !== "ALL" && pMarital !== colFilters.maritalStatus) return false;
      if (colFilters.status !== "ALL" && p.status !== colFilters.status) return false;

      if (fDate && !formattedDate.includes(fDate)) return false;
      if (fName && !p.candidateName.toLowerCase().includes(fName)) return false;
      if (fMobile && !p.mobileNo.toLowerCase().includes(fMobile)) return false;
      if (fDob && !dobText.includes(fDob)) return false;
      if (fState && !p.state.toLowerCase().includes(fState)) return false;
      if (fCity && !p.city.toLowerCase().includes(fCity)) return false;
      if (fAddress && !p.address.toLowerCase().includes(fAddress)) return false;

      if (gq) {
        const matchesGlobal =
          p.candidateName.toLowerCase().includes(gq) ||
          p.mobileNo.toLowerCase().includes(gq) ||
          dobText.includes(gq) ||
          p.city.toLowerCase().includes(gq) ||
          p.state.toLowerCase().includes(gq) ||
          p.address.toLowerCase().includes(gq) ||
          formattedDate.includes(gq);
        if (!matchesGlobal) return false;
      }

      return true;
    });
  }, [profiles, globalSearch, colFilters, lang]);

  const stats = useMemo(() => {
    return {
      total: profiles.length,
      pending: profiles.filter((p) => p.status === "PENDING").length,
      approved: profiles.filter((p) => p.status === "APPROVED").length,
      male: profiles.filter((p) => p.gender === "MALE").length,
      female: profiles.filter((p) => p.gender === "FEMALE").length,
    };
  }, [profiles]);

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
    "w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-[11px] font-normal text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500";

  if (!isSuperAdmin) return null;

  return (
    <DashboardLayout>
      {/* Page Title & Toolbar */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <HeartHandshake className="w-7 h-7 text-slate-800" />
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
          className={`mb-5 p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium ${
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
          <div className="text-xs font-medium text-slate-500">
            {lang === "mr" ? "एकूण नोंदणी" : "Total Profiles"}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">
            {lang === "mr" ? "प्रलंबित" : "Pending"}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">
            {lang === "mr" ? "मंजूर" : "Approved"}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.approved}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">
            {lang === "mr" ? "पुरुष / वर" : "Male"}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.male}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">
            {lang === "mr" ? "स्त्री / वधू" : "Female"}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.female}</div>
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
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-normal text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === "mr" ? "फिल्टर काढा" : "Clear Filters"}</span>
            </button>
          )}
          <span className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-medium">
            {filteredProfiles.length} {lang === "mr" ? "नोंदणी" : "Profiles"}
          </span>
        </div>
      </div>

      {/* Single-Row Table Matching Member Registrations UI */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {/* Row 1: Column Titles with Search/Filter Icons Next to Each Title */}
              <tr className="bg-[#EBF1FA] text-slate-700 text-xs font-medium border-b border-slate-200 whitespace-nowrap">
                <th className="py-2.5 px-2.5 w-8 text-center">{lang === "mr" ? "अ.क्र." : "#"}</th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "दिनांक व वेळ" : "Date & Time"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("date")}
                      title={lang === "mr" ? "दिनांक शोधा" : "Search date"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.date || isColumnFilterActive("date")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-center">{lang === "mr" ? "फोटो" : "Photo"}</th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "उमेदवाराचे नाव" : "Candidate Name"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("candidateName")}
                      title={lang === "mr" ? "नाव शोधा" : "Search name"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.candidateName || isColumnFilterActive("candidateName")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "मोबाईल क्र." : "Mobile No."}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("mobileNo")}
                      title={lang === "mr" ? "मोबाईल शोधा" : "Search mobile"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.mobileNo || isColumnFilterActive("mobileNo")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "जन्मदिनांक" : "Date of Birth"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("dob")}
                      title={lang === "mr" ? "जन्मदिनांक शोधा" : "Search date of birth"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.dob || isColumnFilterActive("dob")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "लिंग" : "Gender"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("gender")}
                      title={lang === "mr" ? "लिंग फिल्टर" : "Filter gender"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.gender || isColumnFilterActive("gender")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Filter className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "वैवाहिक स्थिती" : "Marital Status"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("maritalStatus")}
                      title={lang === "mr" ? "वैवाहिक स्थिती फिल्टर" : "Filter marital status"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.maritalStatus || isColumnFilterActive("maritalStatus")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Filter className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "राज्य" : "State"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("state")}
                      title={lang === "mr" ? "राज्य शोधा" : "Search state"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.state || isColumnFilterActive("state")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "शहर" : "City"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("city")}
                      title={lang === "mr" ? "शहर शोधा" : "Search city"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.city || isColumnFilterActive("city")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "पत्ता" : "Address"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("address")}
                      title={lang === "mr" ? "पत्ता शोधा" : "Search address"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.address || isColumnFilterActive("address")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Search className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-center">{lang === "mr" ? "बायोडाटा" : "Biodata"}</th>

                <th className="py-2.5 px-3 text-left">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{lang === "mr" ? "स्थिती" : "Status"}</span>
                    <button
                      type="button"
                      onClick={() => toggleColumnFilter("status")}
                      title={lang === "mr" ? "स्थिती फिल्टर" : "Filter status"}
                      className={`p-1 rounded hover:bg-slate-200/70 transition cursor-pointer ${
                        openColFilters.status || isColumnFilterActive("status")
                          ? "text-amber-700 bg-amber-100/70"
                          : "text-slate-500"
                      }`}
                    >
                      <Filter className="w-3 h-3" />
                    </button>
                  </div>
                </th>

                <th className="py-2.5 px-3 text-right">{lang === "mr" ? "कृती" : "Actions"}</th>
              </tr>

              {/* Row 2: Shown When Any Column Search/Filter Icon Is Clicked */}
              {anyFilterBoxOpen && (
                <tr className="bg-slate-50/90 border-b border-slate-200 whitespace-nowrap">
                  <th className="py-1.5 px-2 text-center text-[11px] font-normal text-slate-400"></th>
                  <th className="py-1.5 px-2 min-w-[100px]">
                    {(openColFilters.date || isColumnFilterActive("date")) && (
                      <input
                        type="text"
                        autoFocus={openColFilters.date}
                        value={colFilters.date}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, date: e.target.value }))}
                        placeholder={lang === "mr" ? "दिनांक..." : "Date..."}
                        className={colInputClass}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2"></th>
                  <th className="py-1.5 px-2 min-w-[140px]">
                    {(openColFilters.candidateName || isColumnFilterActive("candidateName")) && (
                      <input
                        type="text"
                        autoFocus={openColFilters.candidateName}
                        value={colFilters.candidateName}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, candidateName: e.target.value }))}
                        placeholder={lang === "mr" ? "नाव शोधा..." : "Search name..."}
                        className={colInputClass}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[115px]">
                    {(openColFilters.mobileNo || isColumnFilterActive("mobileNo")) && (
                      <input
                        type="text"
                        autoFocus={openColFilters.mobileNo}
                        value={colFilters.mobileNo}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, mobileNo: e.target.value }))}
                        placeholder={lang === "mr" ? "मोबाईल..." : "Mobile..."}
                        className={colInputClass}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[130px]">
                    {(openColFilters.dob || isColumnFilterActive("dob")) && (
                      <input
                        type="date"
                        autoFocus={openColFilters.dob}
                        value={colFilters.dob}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, dob: e.target.value }))}
                        className={`${colInputClass} cursor-pointer`}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[105px]">
                    {(openColFilters.gender || isColumnFilterActive("gender")) && (
                      <select
                        value={colFilters.gender}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, gender: e.target.value }))}
                        className={`${colInputClass} cursor-pointer`}
                      >
                        <option value="ALL">{lang === "mr" ? "सर्व" : "All"}</option>
                        <option value="MALE">{lang === "mr" ? "पुरुष / वर" : "Male"}</option>
                        <option value="FEMALE">{lang === "mr" ? "स्त्री / वधू" : "Female"}</option>
                      </select>
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[115px]">
                    {(openColFilters.maritalStatus || isColumnFilterActive("maritalStatus")) && (
                      <select
                        value={colFilters.maritalStatus}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, maritalStatus: e.target.value }))}
                        className={`${colInputClass} cursor-pointer`}
                      >
                        <option value="ALL">{lang === "mr" ? "सर्व" : "All"}</option>
                        <option value="UNMARRIED">{lang === "mr" ? "अविवाहित" : "Unmarried"}</option>
                        <option value="DIVORCED">{lang === "mr" ? "विभक्त" : "Divorced"}</option>
                      </select>
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[110px]">
                    {(openColFilters.state || isColumnFilterActive("state")) && (
                      <input
                        type="text"
                        autoFocus={openColFilters.state}
                        value={colFilters.state}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, state: e.target.value }))}
                        placeholder={lang === "mr" ? "राज्य..." : "State..."}
                        className={colInputClass}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[110px]">
                    {(openColFilters.city || isColumnFilterActive("city")) && (
                      <input
                        type="text"
                        autoFocus={openColFilters.city}
                        value={colFilters.city}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, city: e.target.value }))}
                        placeholder={lang === "mr" ? "शहर..." : "City..."}
                        className={colInputClass}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2 min-w-[140px]">
                    {(openColFilters.address || isColumnFilterActive("address")) && (
                      <input
                        type="text"
                        autoFocus={openColFilters.address}
                        value={colFilters.address}
                        onChange={(e) => setColFilters((prev) => ({ ...prev, address: e.target.value }))}
                        placeholder={lang === "mr" ? "पत्ता शोधा..." : "Address..."}
                        className={colInputClass}
                      />
                    )}
                  </th>
                  <th className="py-1.5 px-2"></th>
                  <th className="py-1.5 px-2 min-w-[115px]">
                    {(openColFilters.status || isColumnFilterActive("status")) && (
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
                    )}
                  </th>
                  <th className="py-1.5 px-2 text-right">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="px-2 py-1 text-[11px] font-normal text-amber-700 hover:text-amber-900 bg-amber-50 rounded border border-amber-200 cursor-pointer"
                      >
                        {lang === "mr" ? "रीसेट" : "Reset"}
                      </button>
                    )}
                  </th>
                </tr>
              )}
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs text-slate-800 font-normal">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={14} className="py-3 px-4">
                      <div className="h-3.5 bg-slate-200 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={14} className="p-12 text-center text-slate-500 italic">
                    {lang === "mr"
                      ? "कोणतीही विवाह परिचय नोंदणी आढळली नाही."
                      : "No matching matrimonial profiles found."}
                  </td>
                </tr>
              ) : (
                filteredProfiles.map((profile, idx) => (
                  <tr
                    key={profile.id}
                    onClick={() => setViewingProfile(profile)}
                    className="hover:bg-amber-50/70 transition cursor-pointer border-b border-slate-100/80 whitespace-nowrap"
                    title={lang === "mr" ? "संपूर्ण माहिती पाहण्यासाठी क्लिक करा" : "Click to view full details"}
                  >
                    <td className="py-2.5 px-2.5 text-center text-slate-400 font-normal">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex flex-col leading-tight">
                        <span className="text-slate-800 text-xs font-normal">
                          {formatDateToDDMMYYYY(profile.createdAt)}
                        </span>
                        {formatTimeFromIso(profile.createdAt) && (
                          <span className="text-[10px] font-normal text-slate-400 mt-0.5 leading-none">
                            {formatTimeFromIso(profile.createdAt)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <img
                        src={resolveUploadUrl(profile.photoUrl)}
                        alt={profile.candidateName}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 mx-auto bg-slate-100"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {profile.candidateName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {profile.mobileNo}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {formatDobDisplay(profile)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {getGenderLabel(profile.gender)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {getMaritalStatusLabel(profile.maritalStatus)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {profile.state}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-normal">
                      {profile.city}
                    </td>
                    <td
                      className="py-2.5 px-3 text-slate-800 font-normal max-w-[200px] truncate"
                      title={profile.address}
                    >
                      {profile.address}
                    </td>
                    <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingBiodataProfile(profile)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg font-normal text-xs transition cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-600" />
                          <span>{lang === "mr" ? "बायोडाटा पहा" : "View Pdf"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === profile.id}
                          onClick={() => handleDownloadBiodata(profile)}
                          title={lang === "mr" ? "माहिती डाउनलोड करा" : "Download Information"}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg transition cursor-pointer disabled:opacity-50"
                        >
                          <Download className={`w-3.5 h-3.5 ${downloadingId === profile.id ? "animate-bounce" : ""}`} />
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={profile.status}
                        disabled={updatingStatusId === profile.id}
                        onChange={(e) => handleStatusChange(profile.id, e.target.value)}
                        className="px-2 py-1 bg-white rounded-lg border border-slate-200 text-xs font-normal text-slate-800 focus:outline-none cursor-pointer"
                      >
                        <option value="PENDING">{lang === "mr" ? "प्रलंबित" : "Pending"}</option>
                        <option value="APPROVED">{lang === "mr" ? "मंजूर" : "Approved"}</option>
                        <option value="MATCHED">{lang === "mr" ? "जुळलेले" : "Matched"}</option>
                        <option value="REJECTED">{lang === "mr" ? "नाकारलेले" : "Rejected"}</option>
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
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

      {/* View Profile Detail Modal (MPTM Maroon & Gold Theme) */}
      {viewingProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-[#FAF8F5] rounded-3xl shadow-2xl max-w-2xl w-full border border-amber-900/20 overflow-hidden flex flex-col max-h-[92vh] my-auto animate-in zoom-in-95 duration-200">
            {/* Top Maroon Header with Navlogo */}
            <div className="bg-gradient-to-r from-[#4A0303] via-[#650808] to-[#4A0303] px-5 sm:px-7 py-4 text-white flex items-center justify-between border-b-2 border-amber-500/40 shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-amber-400 shadow-md bg-amber-50/10 flex items-center justify-center shrink-0">
                  <Image
                    src="/Navlogo.png"
                    alt="MPTM Official Logo"
                    width={44}
                    height={44}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-amber-300 tracking-wide">
                    {lang === "mr"
                      ? "जय संताजी • महाराष्ट्र प्रांतिक तैलिक महासभा"
                      : "Jai Santaji • Maharashtra Prantik Tailik Mahasabha"}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                    {lang === "mr" ? "उमेदवाराची संपूर्ण माहिती" : "Candidate Profile Details"}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingProfile(null)}
                className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              {/* Candidate Summary Card */}
              <div className="bg-white rounded-2xl border border-amber-200/80 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-4">
                <img
                  src={resolveUploadUrl(viewingProfile.photoUrl)}
                  alt={viewingProfile.candidateName}
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-300 shadow-sm bg-amber-50 shrink-0"
                />
                <div className="flex-1 text-center sm:text-left">
                  <h4 className="text-lg font-bold text-[#4A0303]">
                    {viewingProfile.candidateName}
                  </h4>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
                    <span className="px-3 py-1 bg-amber-50 text-[#7A0C0C] border border-amber-200 rounded-lg text-xs font-medium">
                      {lang === "mr" ? "जन्मदिनांक:" : "Dob:"} {formatDobDisplay(viewingProfile)}
                    </span>
                    <span className="px-3 py-1 bg-amber-50 text-[#7A0C0C] border border-amber-200 rounded-lg text-xs font-medium">
                      {getGenderLabel(viewingProfile.gender)}
                    </span>
                    <span className="px-3 py-1 bg-amber-50 text-[#7A0C0C] border border-amber-200 rounded-lg text-xs font-medium">
                      {getMaritalStatusLabel(viewingProfile.maritalStatus)}
                    </span>
                  </div>
                </div>
                <span className="sm:ml-auto sm:self-start shrink-0 px-3 py-1 bg-amber-50 text-[#7A0C0C] border border-amber-300 rounded-lg text-xs font-medium">
                  {getStatusLabel(viewingProfile.status)}
                </span>
              </div>

              {/* Personal Info Grid */}
              <div className="bg-white rounded-2xl border border-amber-200/80 p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-stone-400 font-medium block">
                    {lang === "mr" ? "मोबाईल क्रमांक" : "Mobile Number"}
                  </span>
                  <span className="text-stone-900 font-medium flex items-center gap-1.5 mt-1">
                    <Phone className="w-3.5 h-3.5 text-[#7A0C0C]" />
                    {viewingProfile.mobileNo}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 font-medium block">
                    {lang === "mr" ? "नोंदणी दिनांक व वेळ" : "Registration Date & Time"}
                  </span>
                  <span className="text-stone-900 font-medium flex items-center gap-1.5 mt-1">
                    <Calendar className="w-3.5 h-3.5 text-[#7A0C0C]" />
                    {formatDateToDDMMYYYY(viewingProfile.createdAt)}
                    {formatTimeFromIso(viewingProfile.createdAt)
                      ? ` • ${formatTimeFromIso(viewingProfile.createdAt)}`
                      : ""}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 font-medium block">
                    {lang === "mr" ? "शहर" : "City"}
                  </span>
                  <span className="text-stone-900 font-medium mt-1 block">{viewingProfile.city}</span>
                </div>
                <div>
                  <span className="text-stone-400 font-medium block">
                    {lang === "mr" ? "राज्य" : "State"}
                  </span>
                  <span className="text-stone-900 font-medium mt-1 block">{viewingProfile.state}</span>
                </div>
                <div className="sm:col-span-2 pt-2 border-t border-amber-100">
                  <span className="text-stone-400 font-medium block">
                    {lang === "mr" ? "परिसर / संपूर्ण पत्ता" : "Area / Full Address"}
                  </span>
                  <span className="text-stone-800 font-normal flex items-start gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#7A0C0C] shrink-0 mt-0.5" />
                    {viewingProfile.address}
                  </span>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setViewingBiodataProfile(viewingProfile);
                      setViewingProfile(null);
                    }}
                    className="px-4 py-2.5 bg-gradient-to-r from-[#7A0C0C] to-[#5E0808] hover:from-[#5E0808] hover:to-[#4A0303] text-white font-medium text-xs rounded-xl flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-amber-300" />
                    <span>{lang === "mr" ? "बायोडाटा पहा" : "View Biodata"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setViewingImageProfile(viewingProfile);
                      setViewingProfile(null);
                    }}
                    className="px-4 py-2.5 bg-white hover:bg-amber-50 text-[#4A0303] border border-amber-300 font-medium text-xs rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-[#7A0C0C]" />
                    <span>{lang === "mr" ? "फोटो पहा" : "View Image"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingId === viewingProfile.id}
                    onClick={() => handleDownloadBiodata(viewingProfile)}
                    className="px-4 py-2.5 bg-amber-100 hover:bg-amber-200 text-[#4A0303] border border-amber-300 font-medium text-xs rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {downloadingId === viewingProfile.id
                        ? lang === "mr"
                          ? "डाउनलोड होत आहे..."
                          : "Downloading..."
                        : lang === "mr"
                        ? "माहिती डाउनलोड करा"
                        : "Download Information"}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDeletingProfile(viewingProfile);
                    setViewingProfile(null);
                  }}
                  title={lang === "mr" ? "नोंदणी हटवा" : "Delete profile"}
                  aria-label={lang === "mr" ? "नोंदणी हटवा" : "Delete profile"}
                  className="p-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View PDF Biodata Modal (MPTM Maroon & Gold Theme) */}
      {viewingBiodataProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-[#FAF8F5] rounded-3xl max-w-4xl w-full h-[88vh] shadow-2xl border border-amber-900/20 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-[#4A0303] via-[#650808] to-[#4A0303] text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-amber-500/40 shrink-0">
              <div className="flex items-center gap-3 text-sm font-medium truncate">
                <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-400 bg-amber-50/10 flex items-center justify-center shrink-0">
                  <Image
                    src="/Navlogo.png"
                    alt="MPTM Official Logo"
                    width={36}
                    height={36}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="truncate">
                  {lang === "mr" ? "बायोडाटा:" : "Biodata:"} {viewingBiodataProfile.candidateName} ({viewingBiodataProfile.biodataName || "biodata.pdf"})
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={downloadingId === viewingBiodataProfile.id}
                  onClick={() => handleDownloadBiodata(viewingBiodataProfile)}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-[#4A0303] rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === "mr" ? "माहिती डाउनलोड करा" : "Download Information"}</span>
                </button>
                <a
                  href={resolveUploadUrl(viewingBiodataProfile.biodataUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-medium flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === "mr" ? "उघडा" : "Open"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewingBiodataProfile(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-stone-100">
              <iframe
                src={resolveUploadUrl(viewingBiodataProfile.biodataUrl)}
                title="Candidate Biodata"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* View Profile Image Modal (MPTM Maroon & Gold Theme) */}
      {viewingImageProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
          <div className="bg-[#FAF8F5] rounded-3xl max-w-2xl w-full shadow-2xl border border-amber-900/20 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-[#4A0303] via-[#650808] to-[#4A0303] text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-amber-500/40 shrink-0">
              <div className="flex items-center gap-3 text-sm font-medium truncate">
                <div className="w-9 h-9 rounded-full overflow-hidden border border-amber-400 bg-amber-50/10 flex items-center justify-center shrink-0">
                  <Image
                    src="/Navlogo.png"
                    alt="MPTM Official Logo"
                    width={36}
                    height={36}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="truncate">
                  {lang === "mr" ? "फोटो:" : "Photo:"} {viewingImageProfile.candidateName}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={resolveUploadUrl(viewingImageProfile.photoUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-medium flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === "mr" ? "उघडा" : "Open"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setViewingImageProfile(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 bg-stone-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={resolveUploadUrl(viewingImageProfile.photoUrl)}
                alt={viewingImageProfile.candidateName}
                className="max-h-[65vh] w-auto rounded-2xl object-contain border border-amber-200 shadow-md bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (MPTM Maroon & Gold Theme) */}
      {deletingProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#FAF8F5] rounded-3xl max-w-md w-full shadow-2xl border border-amber-900/20 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-[#4A0303] via-[#650808] to-[#4A0303] px-5 py-4 text-white flex items-center justify-between border-b-2 border-amber-500/40">
              <h3 className="text-base font-bold">
                {lang === "mr" ? "विवाह परिचय नोंदणी हटवायची का?" : "Delete Matrimonial Profile?"}
              </h3>
              <button
                type="button"
                onClick={() => setDeletingProfile(null)}
                className="p-1 bg-white/10 hover:bg-white/20 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-xs text-stone-700 leading-relaxed">
                {lang === "mr" ? (
                  <>
                    तुम्हाला खात्री आहे का की तुम्ही{" "}
                    <strong className="text-[#4A0303]">{deletingProfile.candidateName}</strong> यांची नोंदणी हटवू इच्छिता? यामुळे त्यांची माहिती, बायोडाटा व फोटो कायमस्वरूपी हटवला जाईल.
                  </>
                ) : (
                  <>
                    Are you sure you want to delete the matrimonial profile for{" "}
                    <strong className="text-[#4A0303]">{deletingProfile.candidateName}</strong>? This will permanently remove their record, biodata, and photo.
                  </>
                )}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingProfile(null)}
                  className="px-4 py-2 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 font-medium text-xs rounded-xl cursor-pointer"
                >
                  {lang === "mr" ? "रद्द करा" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteProfile}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium text-xs rounded-xl cursor-pointer"
                >
                  {lang === "mr" ? "नोंदणी हटवा" : "Delete Profile"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
