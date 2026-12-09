import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ProductImage } from "@/components/product-image";
import { IMG } from "@/lib/images";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" aria-label="PRSNT home" className="w-fit">
          <Logo className="h-6" />
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-tomato lg:block">
        <div className="absolute inset-10 grid grid-cols-2 gap-4">
          <ProductImage src={IMG.chair} alt="" className="rounded-[28px]" />
          <ProductImage src={IMG.headphones} alt="" className="mt-16 rounded-[28px]" />
          <ProductImage src={IMG.espresso} alt="" className="-mt-16 rounded-[28px]" />
          <ProductImage src={IMG.camera} alt="" className="rounded-[28px]" />
        </div>
        <div className="absolute inset-x-10 bottom-10 rounded-[28px] bg-cream p-7 shadow-lift">
          <p className="font-display text-3xl leading-tight font-black">A little from everyone. <span className="text-tomato">A lot for someone.</span></p>
        </div>
      </div>
    </div>
  );
}
