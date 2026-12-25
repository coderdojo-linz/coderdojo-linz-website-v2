/**
 * linz.coderdojo.net still shows the old website. Until the address moves, every page says so, search engines stay out,
 * and there is no contact form, because sending mail needs DNS records. To work on the form, set this to false locally.
 */
export const BEFORE_LAUNCH: boolean = true;
export const SITE_NAME = 'CoderDojo Linz';
export const CONTACT_EMAIL = 'info@linz.coderdojo.net';
/** Impressum, privacy page and footer. The bank details are in the block `::bankverbindung` on the sponsoring page. */
export const CLUB = {
  name: 'Coding Club Linz e.V.',
  street: 'Birkenweg 16',
  town: '4060 Leonding',
  register: '640875187',
  vat: 'ATU75142409',
};
export const NEWSLETTER_URL = 'https://github.us11.list-manage.com/subscribe?u=94e838cb11a385c5eae673b11&id=6b8e98ac5d';

export const NAVIGATION = [
  { href: '/', label: 'Home' },
  { href: '/termine/', label: 'Termine' },
  { href: '/info/', label: 'Infos' },
  { href: '/mentoren/', label: 'Mentoren' },
  { href: '/sponsoring/', label: 'Sponsoring' },
  { href: '/uebungsanleitungen/', label: 'Übungsanleitungen' },
];

export const BOARD = [
  { slug: 'matthias-ableidinger.jpg', name: 'Matthias Ableidinger', role: 'Schriftführer' },
  { slug: 'pia-gerhofer.jpg', name: 'Pia Gerhofer', role: 'Schriftführer Stv.' },
  { slug: 'karin-huber.jpg', name: 'Karin Huber', role: 'Obmann Stv.' },
  { slug: 'elisabeth-rosemann.jpg', name: 'Elisabeth Rosemann', role: 'Kassierin' },
  { slug: 'raphael-schwarz.png', name: 'Raphael Schwarz', role: 'Kassaprüfer' },
  { slug: 'daniel-sklenitzka.jpg', name: 'Daniel Sklenitzka', role: 'Kassaprüfer' },
  { slug: 'rainer-stropek.jpg', name: 'Rainer Stropek', role: 'Obmann' },
  { slug: 'guenther-ehrenberger.jpg', name: 'Günther Ehrenberger', role: 'Kassier Stv.' },
];
