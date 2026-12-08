export type TabKey = "dashboard" | "add-meal" | "vet-ai";

export type MealType = "croquettes" | "patee" | "friandise";

export type AppetiteType = "super" | "lent" | "reste";

export interface MealEntry {
  id: string;
  authorId: string;
  caregiverName: string;
  mealType: MealType;
  title: string;
  grams: number;
  appetite: AppetiteType;
  note: string;
  fedAtIso: string;
}

export interface VetAppointment {
  id: string;
  authorId: string;
  category: string;
  title: string;
  clinicName: string;
  doctorName: string;
  address: string;
  dateIso: string;
  summary: string;
  weightKg: number;
  status: "upcoming" | "completed";
  reminderEnabled: boolean;
}

export interface HouseholdProfile {
  id: string;
  ownerId: string;
  name: string;
  petName: string;
  petAge: string;
  petWeightKg: number;
  caregivers: string[];
}

export interface AiVetSummary {
  score: number;
  summary: string;
  digestiveStatus: string;
  croquettesPct: number;
  pateePct: number;
  friandisesPct: number;
  suggestedQuestions: string[];
  recommendedDailyGrams: number;
  generatedAtIso: string;
}

export const STITCH_IMAGES = {
  logo: "https://lh3.googleusercontent.com/aida/ALJJyrAD9vgNl--ODgEsbGTSDbGW7eCZSCcgVS6ElZAn_UD5CJToctNUhevcZ0_w2KfHYS3g3lKwiJzRXWPF6jXiO1LKd-6ZTVSsCoFjFSCMXZ66LuFQf8iiRrKcCkOEDLSpCK82rwB9s2Z6c1vIzErbJNcOUieykIWj0c9OrI0Kbrbd-udepYBvKyjYWriGPJlKcVPVUmBVpyPqkByRF1QX7TJv3X-IpiS_-9ze9nJiFJ21",
  laureAvatar:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCFUYE6ArajwKlQ-VL4Hdy8T4d7ZFdAAF5ESBo09lidKuLP4-tLQSgjQzz44IlgR_5AOiGVkgetlHoF0KsMlXLjE2dylLsUypA1FwmvBp9XB9C_wGugW6yr9gHPBAV5kSzwGlP8fxfB6YTZFGqKM5XYdcWfJAVu02JhOzycyXr7tM25pRoyeXYuPyDmRV6n0HsallSVzdYV7AQTv1k99gs4UHyysv-r7j9qnI4FxDE",
  laureHousehold:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuD2IB76gozRKAeOCptOITIvDJKUw4oF8eMJcbptcX04zrCKrr2Qr0GRlMIaxuVHPuG8ZxFa0FCm02AJPvNnNxU9my7ED2uZVAMiDA-Yn8NErvh324uS7E00y8vLsskoeWXxZUTGW3qngb5HpmYaWKe0NOqHBIqabIKgJZ1Hm78QyywkyJQvAmtVF7ZNKCB0xLE9s1yrxRLr14ExnDvdZQS9SIb4j9GNUGwt0ePDa4A",
  lucasHousehold:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCHNF3rz4vzdM8iYbrTImhnucXZPZfKOkIH5WGcNnJirRlAQyVBquRXSDA57aiuYN0VgFssib2f7NCITPGiCJn_GUa7b09wvKkOXl29JgAVgxiw3IGZ5sUqz0Pn4D6IJAa2rvXQ7S7LFBbnNobDaHxpH6Et0U9bJxFL1sTGj2EMr4R49LJMxz-rtljdrbqeQJSTVhagAvRYBhvKtZQIPWgC3eDTXxTPf6hgQATWDgg",
  flynnDashboard:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDKChNZxnWQheVWAXkVxzefKRKad1UGUsLteU7tGw6uuBMQsfqm9QVDnQ0lxWKfFLrWarLpyvBh-KmHjQZZaj4q3QS8O8sgB-TvkE9BABp-LBbqdekmTtp3obq79nrFQCefuODchykMV7IBuN6g7c6B3w92XqSLLHRtqXhndqUfamwSGAoXdMGsOAdP45h8WmhBZyl4x5Lwl1ipME-nNP8ls7xYICjzij6s3NjHmCA",
  flynnWaiting:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuAHo3bEyU1rn7EB7eystj8cpXyBas-uGKX987lqp0KI2TIPnov0HHe0sRWecM8jZ87IrwLeiasrguJmT9ltw77pP7C4J-X-oqGPfdiC2c_124CJiQzYpXj4hT90Hw18rGHA93nAW8J9g-PHSRsVrrbD3frTeDBtxIWqtqbNzrdkGzMCedO6Lyy0OKfCK7nbbdpBa5jP8BeS2j0kTmKxNZyPmpcz34WIPkrD3ZKsXf8",
  flynnVet:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDXmGSqRWhPx5o2eqArBnUzunMikZazcEI4MNRzjRgDpnmpeouuQw-YCXq4PSa4txnCdE9OffsgvQkY-XPsV5kGcwZQjK13-4h-BELirAchB6PqxQnOXy7qI6dJNyc0pwnopuj_U7bJk3R0HrH-rPhv5culonaffb4rzcKI0m72z5Bf1iYDhgYFTuaWkhV5o4kKRn4W0dsM8hGkedpXXheCQRApVFjnfSr7LXSqQ9E",
  drMartin:
    "https://lh3.googleusercontent.com/aida-public/AB6AXuCohkNgmh9mO8YRa1hYMsKff1i5BtI8qOWNZbUdcgnEUcVMp18uCQUiUYLhA6P8xvU6b8Jr6vWdDzIaGZ0ngkrmH_IgeGHmNJJavGZmWdl-h4LBRfELrh_nfmWfH_BnsW69-O7VXF40FJ5pb_TJdHwEdbd1qM5lCnN1zftXVNQzFYF3MVWOZdNjXnuZ-oz3QXMRzXjuOLcYTi_hSSPQ_ZgkedZrwe-yCfJISqqeiOs",
} as const;
