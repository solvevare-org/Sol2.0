import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="agentic-footer mt-auto pb-[132px]">
      <div className="site-container flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-[0.24em] text-black/50">SOLVEVARE</p>
          <p className="mt-3 max-w-md text-black/45">
            <span className="font-medium">Karachi Office:</span>{" "}
            5th Floor, Office 507, Block-14, Mashriq Centre, Gulshan-e-Iqbal, Karachi, 75300, Pakistan.
          </p>
          <p className="mt-4 text-black/45">© 2026 Solvevare LLC · Registered in Wyoming, USA</p>
          <p className="mt-2 text-black/35">
            <a href="tel:+16615484013">(661) 548-4013</a>
            {" · "}
            <a href="tel:+923390102679">+92 339 0102679</a>
            {" · "}
            <a href="mailto:info@solvevare.com">info@solvevare.com</a>
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs tracking-wide">
          <Link href="/services/">Services</Link>
          <Link href="/contact/">Contact</Link>
          <a href="https://calendly.com/solvevare">Book a call</a>
        </div>
      </div>
      <div className="site-container">
        <p className="mt-8 max-w-3xl text-xs text-black/30">
          Product names referenced on the website are trademarks of their respective owners. Solvevare is independent and is not affiliated with those companies unless expressly stated.
        </p>
      </div>
    </footer>
  );
}
