import { NavLink } from "react-router-dom";

const navigationItems = [
  {
    to: "/",
    label: "Discover",
    icon: (
      <path d="M3 12l9-8 9 8v8a2 2 0 01-2 2H5a2 2 0 01-2-2v-8zm6 10v-7h6v7" />
    ),
  },
  {
    to: "/connections",
    label: "Messages",
    icon: (
      <path d="M21 11.5a8.4 8.4 0 01-9 8.5 9.2 9.2 0 01-3.6-.75L3 21l1.65-4.3A8.1 8.1 0 013 11.5 8.4 8.4 0 0112 3a8.4 8.4 0 019 8.5z" />
    ),
  },
  {
    to: "/profile",
    label: "Profile",
    icon: <path d="M20 21a8 8 0 00-16 0m12-13a4 4 0 11-8 0 4 4 0 018 0z" />,
  },
  {
    to: "/premium",
    label: "Premium",
    icon: <path d="M4 19l2-10 6 5 6-5 2 10H4zm2-12l2-3 4 4 4-4 2 3" />,
  },
];

const NavigationItems = ({ variant }) => (
  <>
    {navigationItems.map(({ to, label, icon }) => (
      <NavLink
        key={to}
        to={to}
        end={to === "/"}
        className={({ isActive }) =>
          `${variant}__item ${isActive ? `${variant}__item--active` : ""}`
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          {icon}
        </svg>
        <span>{label}</span>
      </NavLink>
    ))}
  </>
);

export const DesktopNavigation = () => (
  <nav className="desktop-navigation" aria-label="Main navigation">
    <NavigationItems variant="desktop-navigation" />
  </nav>
);

export const MobileNavigation = () => (
  <nav className="mobile-navigation" aria-label="Mobile navigation">
    <NavigationItems variant="mobile-navigation" />
  </nav>
);
