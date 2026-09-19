
export function measurePagePerformance() {
  if (process.env.NODE_ENV !== "development") return
  if (typeof window !== "undefined" && "performance" in window) {
    window.addEventListener("load", () => {

      const pageLoadTime = performance.now()
      console.log(`Pagina s-a încărcat în ${Math.round(pageLoadTime)}ms`)

      setTimeout(() => {
        if ("performance" in window && "getEntriesByType" in performance) {
          const paintMetrics = performance.getEntriesByType("paint")
          const navigationTiming = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming

          if (paintMetrics.length > 0) {
            const fpEntry = paintMetrics.find((entry) => entry.name === "first-paint")
            const fcpEntry = paintMetrics.find((entry) => entry.name === "first-contentful-paint")

            if (fpEntry) {
              console.log(`First Paint: ${Math.round(fpEntry.startTime)}ms`)
            }

            if (fcpEntry) {
              console.log(`First Contentful Paint: ${Math.round(fcpEntry.startTime)}ms`)
            }
          }

          if (navigationTiming) {
            console.log(`DOM Content Loaded: ${Math.round(navigationTiming.domContentLoadedEventEnd)}ms`)
            console.log(`DOM Complete: ${Math.round(navigationTiming.domComplete)}ms`)
          }
        }
      }, 0)
    })
  }
}

export function optimizeResourceLoading() {
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {

    const loadNonCriticalScripts = () => {
      const nonCriticalScripts: string[] = [

      ]

      nonCriticalScripts.forEach((scriptSrc) => {
        const script = document.createElement("script")
        script.src = scriptSrc
        script.async = true
        document.body.appendChild(script)
      })
    }

    window.requestIdleCallback(loadNonCriticalScripts)
  }
}
