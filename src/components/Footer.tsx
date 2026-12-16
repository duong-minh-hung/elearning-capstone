
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__about">
          <h3>CyberSoft E-learning</h3>

          <p>
            Nền tảng khám phá và đăng ký
            các khóa học lập trình.
          </p>
        </div>

        <div className="site-footer__links">
          <h4>Khám phá</h4>

          <Link href="/">Trang chủ</Link>
          <Link href="/courses">Danh sách khóa học</Link>
        </div>

        <div className="site-footer__links">
          <h4>Tài khoản</h4>

          <Link href="/login">Đăng nhập</Link>
          <Link href="/register">Đăng ký</Link>
        </div>
      </div>

      <div className="site-footer__bottom">
        <div className="container">
          © 2026 CyberSoft E-learning.
          Dự án Capstone cuối khóa.
        </div>
      </div>
    </footer>
  );
}
