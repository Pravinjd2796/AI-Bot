"use client";

import React, { useState } from "react";
import { useDarkMode } from "@/hooks/useDarkMode";

export interface DogFormData {
  ownerName: string;
  dogName: string;
  breed: string;
  ageValue: string;
  ageUnit: "months" | "years";
  size: "small" | "medium" | "large" | "";
  weight: string;
  healthConcerns: string;
  currentFood: string;
  allergies: string;
  foodTypes: string[];
}

interface DogIntakeFormProps {
  onSubmit: (data: DogFormData) => void;
}

const FOOD_TYPES = [
  { label: "🍗 Chicken", value: "chicken" },
  { label: "🥩 Beef", value: "beef" },
  { label: "🐟 Salmon", value: "salmon" },
  { label: "🦃 Turkey", value: "turkey" },
  { label: "🦴 Treats", value: "treats" },
];

const HEALTH_SHORTCUTS = [
  "Sensitive stomach",
  "Itchy / dry skin",
  "Low energy",
  "Weight gain",
  "Joint pain",
  "Dull coat",
  "Digestive issues",
  "Frequent vomiting",
  "Dental problems",
  "Allergies",
];

export function DogIntakeForm({ onSubmit }: DogIntakeFormProps) {
  const { isDark, toggle } = useDarkMode();

  const [form, setForm] = useState<DogFormData>({
    ownerName: "",
    dogName: "",
    breed: "",
    ageValue: "",
    ageUnit: "years",
    size: "",
    weight: "",
    healthConcerns: "",
    currentFood: "",
    allergies: "",
    foodTypes: [],
  });
  const [errors, setErrors] = useState<Partial<Record<keyof DogFormData, string>>>({});

  const set =
    (field: keyof DogFormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  const toggleShortcut = (tag: string) => {
    setForm((prev) => {
      const current = prev.healthConcerns.trim();
      if (current.toLowerCase().includes(tag.toLowerCase())) {
        return {
          ...prev,
          healthConcerns: current
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s.toLowerCase() !== tag.toLowerCase())
            .join(", "),
        };
      }
      return { ...prev, healthConcerns: current ? `${current}, ${tag}` : tag };
    });
    setErrors((prev) => ({ ...prev, healthConcerns: undefined }));
  };

  const isTagActive = (tag: string) =>
    form.healthConcerns.toLowerCase().includes(tag.toLowerCase());

  const toggleFoodType = (value: string) => {
    setForm((prev) => ({
      ...prev,
      foodTypes: prev.foodTypes.includes(value)
        ? prev.foodTypes.filter((v) => v !== value)
        : [...prev.foodTypes, value],
    }));
  };

  const validate = () => {
    const errs: Partial<Record<keyof DogFormData, string>> = {};
    if (!form.dogName.trim()) errs.dogName = "Dog's name is required";
    if (!form.breed.trim()) errs.breed = "Breed is required";
    if (!form.ageValue.trim() || isNaN(Number(form.ageValue)))
      errs.ageValue = "Please enter a valid age";
    return errs;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    onSubmit(form);
  };

  const inputCls = (field: keyof DogFormData) =>
    `w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition-colors
     bg-white text-gray-800 dark:bg-gray-700 dark:text-gray-100 dark:placeholder-gray-400
     ${errors[field]
       ? "border-red-400 bg-red-50 dark:bg-red-900/20 focus:ring-red-300"
       : "border-gray-300 hover:border-green-300 dark:border-gray-600 dark:hover:border-green-500"}`;

  const selectCls =
    `w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400
     bg-white text-gray-800 hover:border-green-300
     dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:hover:border-green-500`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col items-center justify-center px-4 py-10 transition-colors duration-300">

      {/* Dark mode toggle — top right */}
      <button
        onClick={toggle}
        aria-label="Toggle dark mode"
        className="fixed top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center text-xl
                   bg-white dark:bg-gray-700 shadow-md border border-gray-200 dark:border-gray-600
                   hover:scale-110 transition-all"
      >
        {isDark ? "☀️" : "🌙"}
      </button>

      {/* Hero */}
      <div className="text-center mb-8 max-w-lg">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 dark:bg-green-900 text-5xl mb-4 shadow-inner">
          🐾
        </div>
        <h1 className="text-3xl font-extrabold text-gray-800 dark:text-gray-100 leading-tight">
          Freshpet Buddy
        </h1>
        <p className="text-green-700 dark:text-green-400 font-semibold mt-1">
          Your Dog&apos;s Personal Nutrition Doctor
        </p>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-3 leading-relaxed">
          Tell Buddy about your dog and their health concerns. Buddy will
          introduce himself, address the problem, and recommend the perfect
          Freshpet meal to help your pup thrive.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden transition-colors duration-300"
      >
        {/* Top bar */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 px-8 py-4 flex items-center gap-3">
          <span className="text-2xl">🩺</span>
          <div>
            <p className="text-white font-bold text-lg leading-none">Dog Intake Form</p>
            <p className="text-green-100 text-xs mt-0.5">
              Fields marked <span className="text-yellow-300 font-bold">*</span> are required
            </p>
          </div>
        </div>

        <div className="px-8 py-6 space-y-7">

          {/* ── Section 1: About You ── */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-green-600 dark:text-green-400 mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 flex items-center justify-center text-xs font-bold">1</span>
              About You
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Your Name <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input type="text" value={form.ownerName} onChange={set("ownerName")} placeholder="e.g. Sarah" className={inputCls("ownerName")} />
            </div>
          </section>

          {/* ── Section 2: Dog Profile ── */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-green-600 dark:text-green-400 mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 flex items-center justify-center text-xs font-bold">2</span>
              Dog Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Dog&apos;s Name <span className="text-yellow-500">*</span>
                </label>
                <input type="text" value={form.dogName} onChange={set("dogName")} placeholder="e.g. Max" className={inputCls("dogName")} />
                {errors.dogName && <p className="text-red-500 text-xs mt-1">{errors.dogName}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Breed <span className="text-yellow-500">*</span>
                </label>
                <input type="text" value={form.breed} onChange={set("breed")} placeholder="e.g. Golden Retriever" className={inputCls("breed")} />
                {errors.breed && <p className="text-red-500 text-xs mt-1">{errors.breed}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Age <span className="text-yellow-500">*</span>
                </label>
                <div className="flex gap-2">
                  <input type="number" min="0" max="30" value={form.ageValue} onChange={set("ageValue")} placeholder="e.g. 3" className={`flex-1 ${inputCls("ageValue")}`} />
                  <select value={form.ageUnit} onChange={set("ageUnit")} className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 bg-white text-gray-800 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600">
                    <option value="months">months</option>
                    <option value="years">years</option>
                  </select>
                </div>
                {errors.ageValue && <p className="text-red-500 text-xs mt-1">{errors.ageValue}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Size</label>
                <select value={form.size} onChange={set("size")} className={selectCls}>
                  <option value="">Select size…</option>
                  <option value="small">Small — under 25 lbs</option>
                  <option value="medium">Medium — 25–60 lbs</option>
                  <option value="large">Large — over 60 lbs</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Weight <span className="text-gray-400 font-normal">(lbs, optional)</span>
                </label>
                <input type="number" min="0" value={form.weight} onChange={set("weight")} placeholder="e.g. 35" className={inputCls("weight")} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Current Food <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input type="text" value={form.currentFood} onChange={set("currentFood")} placeholder="e.g. Royal Canin dry kibble" className={inputCls("currentFood")} />
              </div>
            </div>
          </section>

          {/* ── Section 3: Health ── */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-green-600 dark:text-green-400 mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 flex items-center justify-center text-xs font-bold">3</span>
              Health &amp; Concerns <span className="text-gray-400 font-normal normal-case">(optional)</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Quick-select common concerns (tap to add):</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {HEALTH_SHORTCUTS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleShortcut(tag)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                    isTagActive(tag)
                      ? "bg-green-500 text-white border-green-500 shadow-sm"
                      : "bg-white text-gray-600 border-gray-300 hover:border-green-400 hover:text-green-600 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:border-green-500"
                  }`}
                >
                  {isTagActive(tag) ? "✓ " : ""}{tag}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Describe your dog&apos;s health problems <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                value={form.healthConcerns}
                onChange={set("healthConcerns")}
                rows={3}
                placeholder="e.g. Max has been having loose stools for 2 weeks. He also scratches his ears a lot and his coat looks dull..."
                className={`${inputCls("healthConcerns")} resize-none`}
              />
              {errors.healthConcerns && <p className="text-red-500 text-xs mt-1">{errors.healthConcerns}</p>}
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Known Allergies / Sensitivities <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input type="text" value={form.allergies} onChange={set("allergies")} placeholder="e.g. chicken, wheat, dairy" className={inputCls("allergies")} />
            </div>
          </section>

          {/* ── Section 4: Food Type Preference ── */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-green-600 dark:text-green-400 mb-3 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400 flex items-center justify-center text-xs font-bold">4</span>
              Food Type Preference <span className="text-gray-400 font-normal normal-case ml-1">(optional)</span>
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Select protein types or treats your dog prefers. Buddy will recommend only matching products.</p>
            <div className="flex flex-wrap gap-2">
              {FOOD_TYPES.map((ft) => (
                <button
                  key={ft.value}
                  type="button"
                  onClick={() => toggleFoodType(ft.value)}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                    form.foodTypes.includes(ft.value)
                      ? "bg-green-500 text-white border-green-500 shadow-sm"
                      : "bg-white text-gray-600 border-gray-300 hover:border-green-400 hover:text-green-600 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:border-green-500"
                  }`}
                >
                  {form.foodTypes.includes(ft.value) ? "✓ " : ""}{ft.label}
                </button>
              ))}
            </div>
          </section>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 active:scale-[0.98] text-white font-bold py-4 px-6 rounded-xl text-lg transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
          >
            <span className="text-2xl">🐕</span>
            Talk to Buddy
            <span className="text-xl">→</span>
          </button>

          <p className="text-center text-gray-400 dark:text-gray-500 text-xs pb-2">
            Buddy will personally introduce himself to your dog and recommend the best Freshpet nutrition plan for their specific needs.
          </p>
        </div>
      </form>
    </div>
  );
}
