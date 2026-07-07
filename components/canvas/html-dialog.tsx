"use client"
import { getHTMLWrapper } from "@/lib/frame-wrapper";
import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { CodeBlock, CodeBlockCopyButton } from "../ai-elements/code-block";

const HtmlDialog = ({
    open,
    title,
    theme_style,
    onOpenChange,
    html
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    title?: string;
    theme_style?: string;
    html: string;
}) => {
    const fullHtml = getHTMLWrapper(html, title, theme_style);
    
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-full sm:max-w-7xl h-[90vh] p-0 gap-0">
                <DialogHeader className="px-6 py-4 border-b">
                    <DialogTitle className="flex items-center gap-2">
                        <span className="font-mono text-sm text-muted-foreground">HTML</span>
                        <span className="text-base">{title || "Untitled"}</span>
                    </DialogTitle>
                </DialogHeader>
                <div className="relative w-full h-[calc(90vh-65px)] overflow-hidden">
                    <CodeBlock
                        className="w-full h-full overflow-auto"
                        code={fullHtml}
                        language="html"
                        showLineNumbers
                    >
                        <CodeBlockCopyButton className="fixed top-20 right-14 z-50 bg-muted!" />
                    </CodeBlock>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default HtmlDialog