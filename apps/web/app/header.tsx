const destinations = ["Today", "Goals", "Sheets", "Revision", "Profile"];

export function Header({ current, mode }: { current: string; mode: string }) {
  return <header>
    <b>Planly</b>
    <nav aria-label="Main">
      {destinations.map(name => <a key={name} href={"/" + name.toLowerCase()}
        aria-current={current === name ? "page" : undefined}>{name}</a>)}
    </nav>
    <small>{mode}</small>
  </header>;
}
