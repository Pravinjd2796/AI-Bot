"use client";

import React from "react";

interface Product {
  name: string;
  description: string;
  url: string;
  category: string;
  protein: string;
}

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const categoryEmoji =
    product.category === "refrigerated_meals" ? "🍖" : "🎁";
  const proteinEmoji =
    ({
      chicken: "🐔",
      beef: "🐄",
      turkey: "🦃",
      salmon: "🐟",
      multi: "🌈",
    } as Record<string, string>)[product.protein] || "🥘";

  return (
    <div className="bg-gradient-to-br from-green-50 to-orange-50 border border-green-200 rounded-lg p-4 shadow-md hover:shadow-lg transition-shadow dark:from-gray-800 dark:to-gray-750 dark:border-gray-600 dark:bg-gray-800">
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-bold text-gray-800 dark:text-gray-100 text-sm flex-1 pr-2">
          {product.name}
        </h3>
        <span className="text-lg">{categoryEmoji}</span>
      </div>

      <p className="text-gray-600 dark:text-gray-300 text-xs mb-3 line-clamp-2">
        {product.description}
      </p>

      <div className="flex gap-2 mb-3">
        <span className="inline-flex items-center gap-1 bg-white dark:bg-gray-700 dark:text-gray-200 px-2 py-1 rounded text-xs border border-green-200 dark:border-gray-600">
          {proteinEmoji} {product.protein}
        </span>
        <span className="inline-flex items-center gap-1 bg-white dark:bg-gray-700 dark:text-gray-200 px-2 py-1 rounded text-xs border border-orange-200 dark:border-gray-600">
          {product.category === "refrigerated_meals" ? "🍽️ Meal" : "🎉 Treat"}
        </span>
      </div>

      <a
        href={product.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-3 rounded text-xs transition-colors"
      >
        Shop on Freshpet →
      </a>
    </div>
  );
}
