
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { User } from "lucide-react";

const navLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/opportunities", label: "Opportunities" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/faq", label: "FAQ" },
];

const Navbar = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <nav className="sticky top-0 z-40 border-b border-[#123520] bg-[#18452B] px-4 text-white md:px-8">
      <div className="container max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="py-4 text-base font-bold tracking-tight text-white hover:text-[#F5E6B8] md:text-lg">
          Rocks for a Reason
        </Link>
        
        {/* Desktop Navigation */}
        <ul className="hidden lg:flex gap-8 items-center justify-center flex-1 ml-8">
        {navLinks.map(({ to, label }) => (
          <li key={to}>
            <Link
              to={to}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${location.pathname === to ? "border border-[#F5E6B8]/30 bg-[#F5E6B8]/15 text-[#F5E6B8]" : "text-[#E8EFEA]/80 hover:text-white"}`}
            >
              {label}
            </Link>
          </li>
        ))}
        {user ? (
          <>
            {(user.isAdmin || user.isClubAdmin) && (
              <li>
                <Link
                  to="/admin"
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors ${location.pathname === "/admin" ? "border border-[#F5E6B8]/30 bg-[#F5E6B8]/15 text-[#F5E6B8]" : "text-[#E8EFEA]/80 hover:text-white"}`}
                >
                  Admin
                </Link>
              </li>
            )}
            <li className="flex items-center gap-2 pl-2">
              <User size={20} className="text-accent" />
              <span className="hidden font-medium text-[#F5E6B8] xl:block">{user.full_name || user.email}</span>
            </li>
            <li>
              <button
                onClick={handleLogout}
                className="ml-3 rounded-full bg-[#E5C76B] px-4 py-1.5 font-semibold text-[#143621] shadow-sm transition-colors hover:bg-[#D9B957]"
              >Logout</button>
            </li>
          </>
        ) : (
          <>
            <li><Link to="/login" className="rounded-md px-3 py-1.5 font-medium text-[#E8EFEA]/80 transition-colors hover:text-white">Login</Link></li>
            <li><Link to="/register" className="rounded-md border border-[#F5E6B8]/30 bg-[#F5E6B8]/15 px-3 py-1.5 font-medium text-[#F5E6B8] transition-colors hover:bg-[#F5E6B8]/20">Register</Link></li>
            
          </>
        )}
        </ul>
        
        {/* Mobile Navigation */}
        <div className="lg:hidden flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-2">
              <User size={20} className="text-accent" />
              <button
                onClick={handleLogout}
                className="bg-accent hover:bg-accent/80 text-accent-foreground font-semibold py-1.5 px-3 rounded-lg shadow transition text-sm"
              >Logout</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link to="/login" className="rounded-md px-3 py-1.5 text-sm font-semibold text-white">Login</Link>
              <Link to="/register" className="rounded-md bg-[#E5C76B] px-3 py-1.5 text-sm font-semibold text-[#143621]">Register</Link>
            </div>
          )}
        </div>
        
        {/* Mobile Menu - Simple bottom navigation for small screens */}
        <ul className="lg:hidden fixed bottom-0 left-0 right-0 bg-primary border-t border-border flex justify-around py-2 z-50">
          {navLinks.map(({ to, label }) => (
            <li key={to}>
              <Link
                to={to}
                className={`flex flex-col items-center px-2 py-1 text-center text-xs transition-colors ${location.pathname === to ? "rounded-md bg-[#F5E6B8]/15 text-[#F5E6B8]" : "text-white/80 hover:text-white"}`}
              >
                <span>{label}</span>
              </Link>
            </li>
          ))}
          {(user?.isAdmin || user?.isClubAdmin) && (
            <li>
              <Link
                to="/admin"
                className={`flex flex-col items-center px-2 py-1 text-center text-xs transition-colors ${location.pathname === "/admin" ? "rounded-md bg-[#F5E6B8]/15 text-[#F5E6B8]" : "text-white/80 hover:text-white"}`}
              >
                <span>Admin</span>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
