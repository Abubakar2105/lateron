import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeftIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import React from "react";

const Header = ({projectName}:{projectName?: string}) =>{
    const router = useRouter();
    const {theme, setTheme} = useTheme();
    const isDark = theme === 'dark';

    return <div className="sticky top-0">
        <header className="border-b border-border/40 bg-card/50 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-4">
                <Logo/>
                <Button size="icon-sm"
                variant="ghost"
                className="rounded-full bg-muted!"
                onClick={()=> router.push("/")}
                >
                <ArrowLeftIcon className="size-4"/>
                </Button>
                <p className="max-w-50 truncate font-medium">
                    {projectName || "Untitled Project"} 
                </p>
            </div>

            <div className="flex items-center gap-3"> 
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative rounded-md h-8 w-8 text-[#444444] hover:text-[#888888] hover:bg-[#111111] transition-colors"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                    >
                    <SunIcon className={cn("absolute h-4 w-4 transition-all", isDark ? "scale-100 opacity-100" : "scale-0 opacity-0")} />
                    <MoonIcon className={cn("absolute h-4 w-4 transition-all", !isDark ? "scale-100 opacity-100" : "scale-0 opacity-0")} />
                </Button>
            </div>

        </div>
        </header>
            </div>
}

export default Header;