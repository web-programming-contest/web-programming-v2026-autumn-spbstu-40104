export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <img src="/assets/logo.svg" alt="" width="34" height="34" />
            <span>Gadget Hub</span>
          </div>
          <p>Магазин надёжных гаджетов</p>
          <div className="social-links">
            <a
              href="https://t.me/"
              target="_blank"
              rel="noreferrer"
              aria-label="Telegram"
            >
              <img
                src="/assets/social/telegram.png"
                alt=""
                width="30"
                height="30"
              />
            </a>
            <a
              href="https://vk.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="ВКонтакте"
            >
              <img src="/assets/social/vk.png" alt="" width="30" height="30" />
            </a>
            <a
              href="https://wa.me/"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
            >
              <img
                src="/assets/social/whatsapp.png"
                alt=""
                width="30"
                height="30"
              />
            </a>
          </div>
        </div>
        <div className="footer-contacts">
          <a className="footer-phone" href="tel:88006783424">
            8 (800) 678-34-24
          </a>
          <a href="mailto:gadget@hub.ru">gadget@hub.ru</a>
          <span>Санкт-Петербург, ул. Барочная, д. 7, корпус 2</span>
        </div>
        <div className="footer-legal">
          <span>© 2024 ООО «Гаджет Хаб».</span>
          <span>Все права защищены</span>
        </div>
      </div>
    </footer>
  );
}
