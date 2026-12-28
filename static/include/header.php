<?php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$logged_in = ($_SESSION['logged_in'] ?? false) === true;

?>

<script>
    const logged_in = <?= json_encode($logged_in) ?>;
</script>

<header>
    <div class="brand">
        <img src="/static/image/logo.png" alt="Li-Deploy image">
        <h2>Li-Deploy</h2>
    </div>
    <nav>
        <a id="main-page">صفحه اصلی</a>
        <?php
            if (!$logged_in) {
                echo '<a id="login-page">ورود</a>';
            } else {
                echo '<a id="dashboard-page">داشبورد</a>';
            }
        ?>
        <a id="support-page">پشتیبانی</a>
        <a href="https://lithiumteam.github.io" target="_blank">وبسایت لیتیوم</a>
    </nav>
</header>