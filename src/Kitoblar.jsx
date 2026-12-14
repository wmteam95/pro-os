import { BooksPanel } from './Books.jsx';

export default function Kitoblar({ go }) {
  return (
    <div class="page">
      <div class="top"><div><h1>Kitoblar</h1><span class="muted">{new Date().getFullYear()} yil</span></div></div>
      <BooksPanel go={go} />
    </div>
  );
}
