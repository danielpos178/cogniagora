"use client"

import { useEffect } from "react"
import { measurePagePerformance, optimizeResourceLoading } from "@/lib/utils/performance"

export function PerformanceMonitor() {
  useEffect(() => {

    measurePagePerformance()

    optimizeResourceLoading()

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (connection?.saveData !== true) {
      const pagesToPrefetch = ["/dashboard", "/lectii", "/agenda", "/todo"]

      pagesToPrefetch.forEach((page) => {
        const link = document.createElement("link")
        link.rel = "prefetch"
        link.href = page
        document.head.appendChild(link)
      })
    }
  }, [])

  return null
}
