"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { Award, Star, Share2, MessageSquare, Users, Briefcase, Copy, Check } from "lucide-react"
import confetti from "canvas-confetti"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { toast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"

interface BadgeInfo {
  id: string
  name: string
  description: string
  color: string

  icon: string
  xp_reward?: number
}

interface BadgeUnlockPopupProps {

  badgeId?: string
  badge?: BadgeInfo | null
  open?: boolean
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onClose?: () => void
}

export function BadgeUnlockPopup({
  badgeId,
  badge: propsBadge,
  open,
  isOpen,
  onOpenChange,
  onClose,
}: BadgeUnlockPopupProps) {
  const [badge, setBadge] = useState<BadgeInfo | null>(propsBadge || null)
  const [copied, setCopied] = useState(false)
  const supabase = useMemo(() => createClient(), [])

  const ICON_MAP: Record<string, React.ReactNode> = {
    Award: <Award className="h-6 w-6" />,
    Star: <Star className="h-6 w-6" />,
    Share2: <Share2 className="h-6 w-6" />,
    MessageSquare: <MessageSquare className="h-6 w-6" />,
    Users: <Users className="h-6 w-6" />,
    Briefcase: <Briefcase className="h-6 w-6" />,
    Copy: <Copy className="h-6 w-6" />,
    Check: <Check className="h-6 w-6" />,
  }

  const dialogOpen = open !== undefined ? open : isOpen !== undefined ? isOpen : false

  const handleOpenChange = (newOpen: boolean) => {
    if (onOpenChange) onOpenChange(newOpen)
    if (!newOpen && onClose) onClose()
  }

  useEffect(() => {

    if (propsBadge) {
      setBadge(propsBadge)
      return
    }

    if (badgeId && dialogOpen) {

      const fetchBadge = async () => {
        const { data } = await supabase
          .from("badges")
          .select("id, name, description, color, icon")
          .eq("id", badgeId)
          .single()

        if (data) {
          setBadge({
            id: data.id,
            name: data.name,
            description: data.description ?? "",
            color: data.color || "bg-primary",
            icon: data.icon || "Award",
          })
        } else {
          setBadge(null)
        }
      }

      void fetchBadge()

      void confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#1c83e2", "#eebe13", "#eecc43", "#e97815", "#f73009"],
      })
    }
  }, [badgeId, dialogOpen, propsBadge, supabase])

  const handleShare = (platform: "twitter" | "facebook" | "linkedin") => {
    if (!badge) return

    const text = encodeURIComponent(`Am deblocat insigna "${badge.name}"! ${badge.description || ''} #CogniSpace`)
    const url = encodeURIComponent(window.location.origin)

    let shareUrl = ""
    switch (platform) {
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${url}`
        break
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${text}`
        break
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}&summary=${text}`
        break
    }

    window.open(shareUrl, "_blank", "width=600,height=400")
  }

  const copyToClipboard = () => {
    if (!badge) return

    navigator.clipboard.writeText(`Am deblocat insigna "${badge.name}"! ${badge.description || ''} #CogniSpace`).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
        toast({
          title: "Copiat!",
          description: "Textul a fost copiat în clipboard.",
        })
      },
      (err) => {
        console.error("Nu s-a putut copia textul: ", err)
      },
    )
  }

  if (!badge) return null

  return (
    <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">Insignă deblocată!</DialogTitle>

          <DialogDescription className="text-center">
            Felicitări! Ai deblocat o nouă insignă pentru progresul tău.
          </DialogDescription>

        </DialogHeader>

        <div className="flex flex-col items-center py-6">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
            }}
            className={`w-24 h-24 rounded-full ${badge.color} flex items-center justify-center mb-4`}
          >
            {ICON_MAP[badge.icon] || <Award className="h-6 w-6" />}
          </motion.div>

          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center"
          >
            <h3 className="text-xl font-bold mb-2">{badge.name}</h3>

            <p className="text-muted-foreground">{badge.description}</p>

            {badge.xp_reward && (
              <div className="mt-2 inline-block bg-primary/10 text-primary font-medium rounded-full px-3 py-1">
                +{badge.xp_reward} XP
              </div>

            )}
          </motion.div>

        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto">
                <Share2 className="mr-2 h-4 w-4" />
                Distribuie
              </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handleShare("twitter")}>
                <MessageSquare className="mr-2 h-4 w-4" />
                <span>Twitter</span>

              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => handleShare("facebook")}>
                <Users className="mr-2 h-4 w-4" />
                <span>Facebook</span>

              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => handleShare("linkedin")}>
                <Briefcase className="mr-2 h-4 w-4" />
                <span>LinkedIn</span>

              </DropdownMenuItem>

              <DropdownMenuItem onClick={copyToClipboard}>
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                <span>Copiază text</span>

              </DropdownMenuItem>

            </DropdownMenuContent>

          </DropdownMenu>

          <Button onClick={() => handleOpenChange(false)} className="w-full sm:w-auto">
            Continuă
          </Button>

        </DialogFooter>

      </DialogContent>

    </Dialog>

  )
}
