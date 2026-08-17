"use client"

import { DownloadIcon, RotateCcwIcon } from "lucide-react"
import { Button } from "./ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog"
import { CERTIFICATE_COURSE_TITLE, downloadCertificateFile } from "@/lib/certificate"

export function RetakeQuizDialog({
    open,
    onOpenChange,
    onConfirm,
    scoreLabel,
    completedDate,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    onConfirm: () => void
    scoreLabel?: string
    completedDate?: string
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Retake the quiz?</DialogTitle>
                    <DialogDescription>
                        Starting a retake removes your current certificate. It is saved only in this
                        browser, so download it before you continue if you want to keep it. You will not
                        be able to get this certificate back.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="sm:flex-row-reverse sm:flex-wrap">
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={() => {
                            onOpenChange(false)
                            onConfirm()
                        }}
                    >
                        <RotateCcwIcon data-icon="inline-start" />
                        Start retake
                    </Button>
                    {scoreLabel && completedDate ? (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                downloadCertificateFile({
                                    courseTitle: CERTIFICATE_COURSE_TITLE,
                                    scoreLabel,
                                    completedDate,
                                })
                            }
                        >
                            <DownloadIcon data-icon="inline-start" />
                            Download certificate
                        </Button>
                    ) : null}
                    <DialogClose render={<Button type="button" variant="ghost" />}>
                        Cancel
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}