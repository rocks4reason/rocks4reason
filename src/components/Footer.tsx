
const Footer = () => (
  <footer className="w-full border-t border-border bg-card py-6 text-card-foreground">
    <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-2 px-4 text-sm">
      <span className="font-bold">Rocks for a Reason</span>
      <div className="flex flex-col items-center gap-1 md:flex-row md:gap-4">
        <span>Built by Vahishrit Kale</span>
        <span>&copy; {new Date().getFullYear()} Westfield High School</span>
      </div>
    </div>
  </footer>
);

export default Footer;
