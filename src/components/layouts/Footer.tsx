const Footer = () => {
  return (
    <footer className="bg-white border-t mt-8 py-6">
      <div className="container mx-auto px-4">
        <div className="text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} LokalMitra - Your city, simplified</p>
          <p className="mt-2">Discover local gems and hidden treasures</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;