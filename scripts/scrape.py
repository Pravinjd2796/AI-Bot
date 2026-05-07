#!/usr/bin/env python3
"""Standalone scraper script."""
import asyncio
import sys
sys.path.insert(0, "..")

from backend.scraper.freshpet_scraper import scrape_freshpet_products, save_products

async def main():
    products = await scrape_freshpet_products()
    await save_products(products)
    print(f"Scraped and saved {len(products)} products!")

if __name__ == "__main__":
    asyncio.run(main())
