import Link from "next/link"

const Logo = ()=>{
    return <Link href='/' className="flex-1 flex items-center gap-2 text-2xl">
        <span className="font-semibold text-foreground">Lateron</span>
    </Link>
}

export default Logo