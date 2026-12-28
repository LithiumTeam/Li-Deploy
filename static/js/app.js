
var app = document.getElementById('app');
var state = 0;
var dashboardData = null;

const escapeHTML = (value) => {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
};

const request = async (url, options = {}) => {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || data.error || 'Request failed');
    }

    return data;
};

const render_login = () => {
    app.innerHTML = `
        <div class="page">
            <div class="card">
                <div class="card-head">
                    <div>
                        <h1>ورود به حساب</h1>
                        <p class="card-sub">کد یک‌بارمصرف برای شما ارسال می‌شود</p>
                    </div>
                </div>
                <div class="card-body">
                    <label class="field">
                        <span class="field-label">ایمیل</span>
                        <input placeholder="you@example.com" name="email" type="email" required>
                    </label>
                    <button class="btn" id="continue-login">ادامه</button>
                </div>
            </div>
        </div>
    `;

    const send_email = async (email) => {
        return await request('/api/login/index.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                to: email
            })
        });
    };

    const check_code = async (code) => {
        return await request('/api/verify-login/index.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                code: code
            })
        });
    };

    document.getElementById('continue-login').addEventListener('click', async () => {
        const emailInput = document.getElementsByName('email')[0];
        const email = emailInput.value.trim();

        if (!email || !emailInput.checkValidity()) {
            alert('لطفاً ایمیل معتبر وارد کنید.');
            return;
        }

        app.innerHTML = '<div class="loader"></div>';

        try {
            const result = await send_email(email);

            if (!result.success) {
                throw new Error(result.error || 'Email sending failed');
            }

            app.innerHTML = `
                <div class="page">
                    <div class="card">
                        <div class="card-head">
                            <div>
                                <h1>کد ورود</h1>
                                <p class="card-sub">کد را از ایمیل خود دریافت کنید</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <label class="field">
                                <span class="field-label">کد ۴ رقمی</span>
                                <input placeholder="••••" name="code" type="text" inputmode="numeric" maxlength="4" required>
                            </label>
                            <button class="btn" id="submit-login">ادامه</button>
                            <a class="note-link" href="https://gmail.com/" target="_blank" rel="noopener noreferrer">
                                لینک به ایمیل باکس شما
                            </a>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('submit-login').addEventListener('click', async () => {
                const codeInput = document.getElementsByName('code')[0];
                const code = codeInput.value.trim();

                if (!/^\d{4}$/.test(code)) {
                    alert('کد ورود باید ۴ رقم باشد.');
                    return;
                }

                app.innerHTML = '<div class="loader"></div>';

                try {
                    const result = await check_code(code);

                    if (result.success) {
                        alert('با موفقیت وارد حساب کاربری شدید!');
                        window.location.href = '/home';
                    } else {
                        throw new Error(result.error || 'Incorrect code');
                    }

                } catch (error) {
                    console.error(error);

                    app.innerHTML = `
                        <div class="page">
                            <div class="card">
                                <div class="card-head">
                                    <div>
                                        <h1>کد وارد شده معتبر نیست!</h1>
                                        <p class="card-sub">کد اشتباه است یا منقضی شده است</p>
                                    </div>
                                </div>
                                <div class="card-body">
                                    <button class="btn" id="retry-login">تلاش مجدد</button>
                                </div>
                            </div>
                        </div>
                    `;

                    document.getElementById('retry-login').addEventListener('click', render_login);
                }
            });

        } catch (error) {
            console.error(error);

            app.innerHTML = `
                <div class="page">
                    <div class="card">
                        <div class="card-head">
                            <div>
                                <h1>خطا در ارسال درخواست!</h1>
                                <p class="card-sub">${escapeHTML(error.message)}</p>
                            </div>
                        </div>
                        <div class="card-body">
                            <button class="btn" id="retry-login">تلاش مجدد</button>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('retry-login').addEventListener('click', render_login);
        }
    });
};

const render_main = () => {
    document.title = 'Li-Deploy';

    const loginAction = logged_in
        ? ''
        : '<div class="page-actions"><button class="btn" id="main-login">ورود</button></div>';

    app.innerHTML = `
        <div class="page">
            <div class="page-head">
                <div>
                    <h1>Li-Deploy</h1>
                    <p class="page-sub">سرویس آپلود فایل PHP برای تست در محیط دپلویمنت</p>
                </div>
                ${loginAction}
            </div>
            <div class="card wide">
                <div class="card-body">
                    <p class="card-sub">
                        سورس PHP خود را آپلود کنید و آن را به صورت رایگان در یک محیط دپلویمنت تست کنید.
                        پس از ساخت پروژه، لینک اختصاصی دریافت می‌کنید.
                    </p>
                </div>
            </div>
        </div>
    `;

    const loginButton = document.getElementById('main-login');

    if (loginButton) {
        loginButton.addEventListener('click', () => {
            update(1);
        });
    }
};

const render_project_management = async (projectCode) => {
    document.title = 'Li-Deploy | مدیریت پروژه';

    app.innerHTML = `
        <div class="page">
            <div class="page-head">
                <div>
                    <h1>مدیریت پروژه</h1>
                    <p class="page-sub">مشاهده جزئیات و پیکربندی پروژه</p>
                </div>
                <div class="page-actions">
                    <button class="btn secondary" id="back-dashboard">بازگشت به داشبورد</button>
                </div>
            </div>
            <div class="card wide">
                <div class="card-body" id="project-detail">
                    <div class="loader"></div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('back-dashboard').addEventListener('click', () => {
        update(2);
    });

    try {
        if (!projectCode) {
            throw new Error('کد پروژه مشخص نشده است.');
        }

        const data = await request('/api/project/get/index.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                code: projectCode
            })
        });

        const project = data.project;

        if (!project) {
            throw new Error('اطلاعات پروژه دریافت نشد.');
        }

        document.getElementById('project-detail').innerHTML = `
            <dl class="detail-list">
                <div class="detail-item">
                    <dt>نام پروژه</dt>
                    <dd>${escapeHTML(project.name)}</dd>
                </div>
                <div class="detail-item">
                    <dt>کد پروژه</dt>
                    <dd><code>${escapeHTML(project.code)}</code></dd>
                </div>
                <div class="detail-item">
                    <dt>مدیر</dt>
                    <dd>${escapeHTML(project.manager)}</dd>
                </div>
                <div class="detail-item">
                    <dt>لینک پروژه</dt>
                    <dd>
                        <a href="${escapeHTML(project.url)}" target="_blank" rel="noopener noreferrer">
                            ${escapeHTML(project.url)}
                        </a>
                    </dd>
                </div>
                <div class="detail-item">
                    <dt>تاریخ ساخت</dt>
                    <dd>${escapeHTML(project.created_at)}</dd>
                </div>
            </dl>
        `;

    } catch (error) {
        console.error(error);

        document.getElementById('project-detail').innerHTML = `
            <div class="empty-state">
                <p>${escapeHTML(error.message)}</p>
                <button class="btn secondary" id="back-dashboard">بازگشت به داشبورد</button>
            </div>
        `;

        document.getElementById('back-dashboard').addEventListener('click', () => {
            update(2);
        });
    }
};

const render_dashboard = async () => {
    document.title = 'Li-Deploy | داشبورد';

    app.innerHTML = '<div class="loader"></div>';

    try {
        const data = await request('/api/project/check');

        dashboardData = data;

        const totalProjects = Number(data.total_projects || 0);
        const hasProjects = data.has_projects === true;

        let content = '';

        if (hasProjects && data.project_code) {
            content = '<button id="open-project" class="btn">مشاهده پروژه</button>';
        } else {
            content = '<button id="create-project" class="btn">ساخت پروژه</button>';
        }

        const deleteButton = hasProjects
            ? '<button id="delete-project" class="btn danger">حذف پروژه</button>'
            : '';

        app.innerHTML = `
            <div class="page">
                <div class="page-head">
                    <div>
                        <h1>داشبورد</h1>
                        <p class="page-sub">سلام <strong>${escapeHTML(data.user_email || '')}</strong></p>
                    </div>
                    <div class="page-actions">
                        <button id="logout-button">خروج از حساب</button>
                    </div>
                </div>

                <div class="grid">
                    <div class="card stat-card">
                        <div class="stat-value">${totalProjects}</div>
                        <div class="stat-label">پروژه ساخته شده</div>
                    </div>

                    <div class="card stat-card">
                        <div class="stat-value" style="font-size: 16px; padding: 8px 0;">${hasProjects ? '<code>' + escapeHTML(data.project_code || '') + '</code>' : '—'}</div>
                        <div class="stat-label">کد پروژه فعلی</div>
                    </div>

                    <div class="card actions-card">
                        <div class="card-head">
                            <div>
                                <h2>اقدامات</h2>
                                <p class="card-sub">مدیریت پروژه فعلی</p>
                            </div>
                        </div>
                        <div class="card-body">
                            ${content}
                            ${deleteButton ? '<div class="btn-row">' + deleteButton + '</div>' : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('logout-button').addEventListener('click', () => {
            window.location.href = '/api/logout/index.php';
        });

        const createButton = document.getElementById('create-project');

        if (createButton) {
            createButton.addEventListener('click', render_create_project);
        }

        const openButton = document.getElementById('open-project');

        if (openButton) {
            openButton.addEventListener('click', () => {
                render_project_management(data.project_code);
            });
        }

        const deleteProjectBtn = document.getElementById('delete-project');

        if (deleteProjectBtn) {
            deleteProjectBtn.addEventListener('click', async () => {
                if (!confirm('آیا از حذف پروژه اطمینان دارید؟')) {
                    return;
                }

                deleteProjectBtn.disabled = true;

                try {
                    await request('/api/project/delete/index.php', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            code: data.project_code
                        })
                    });

                    alert('پروژه با موفقیت حذف شد.');
                    update(2);
                } catch (error) {
                    console.error(error);
                    alert('حذف پروژه انجام نشد: ' + error.message);
                    deleteProjectBtn.disabled = false;
                }
            });
        }

    } catch (error) {
        console.error(error);

        app.innerHTML = `
            <div class="page">
                <div class="page-head">
                    <div>
                        <h1>داشبورد</h1>
                        <p class="page-sub">خطا در دریافت اطلاعات</p>
                    </div>
                </div>
                <div class="card wide">
                    <div class="card-body">
                        <p>${escapeHTML(error.message)}</p>
                        <div class="btn-row">
                            <button class="btn secondary" id="retry-dashboard">تلاش مجدد</button>
                            ${!logged_in ? '<button class="btn secondary" id="back-login">ورود به حساب</button>' : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('retry-dashboard').addEventListener('click', render_dashboard);

        const backLogin = document.getElementById('back-login');

        if (backLogin) {
            backLogin.addEventListener('click', () => {
                update(1);
            });
        }
    }
};

const render_create_project = () => {
    document.title = 'Li-Deploy | ساخت پروژه';

    app.innerHTML = `
        <div class="page">
            <div class="page-head">
                <div>
                    <h1>ساخت پروژه جدید</h1>
                    <p class="page-sub">سورس PHP خود را آپلود کنید</p>
                </div>
                <div class="page-actions">
                    <button class="btn secondary" id="back-dashboard">بازگشت به داشبورد</button>
                </div>
            </div>

            <form id="project-form" class="card wide">
                <div class="card-body">
                    <div class="field-row">
                        <label class="field grow">
                            <span class="field-label">نام پروژه</span>
                            <input type="text" id="project-name" placeholder="my-project" required>
                        </label>
                    </div>

                    <input type="file" id="php-source" accept=".php" hidden required>

                    <div class="btn-row">
                        <label for="php-source" class="btn">آپلود سورس PHP</label>
                        <button type="button" class="btn secondary" id="back-dashboard-2">بازگشت به داشبورد</button>
                    </div>

                    <p class="note">
                        این سورس در صفحه ایندکس ("/") قرار می‌گیرد.
                    </p>

                    <div id="upload-result"></div>
                </div>
            </form>
        </div>
    `;

    document.getElementById('back-dashboard').addEventListener('click', () => {
        update(2);
    });

    document.getElementById('back-dashboard-2').addEventListener('click', () => {
        update(2);
    });

    const fileInput = document.getElementById('php-source');

    fileInput.addEventListener('change', async () => {
        const file = fileInput.files[0];

        if (!file) return;

        const projectName = document.getElementById('project-name').value.trim();

        if (!projectName) {
            alert('لطفاً نام پروژه را وارد کنید.');
            fileInput.value = '';
            return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(projectName)) {
            alert('نام پروژه فقط می‌تواند شامل حروف انگلیسی، اعداد، - و _ باشد.');
            fileInput.value = '';
            return;
        }

        if (!file.name.toLowerCase().endsWith('.php')) {
            alert('فقط فایل PHP مجاز است.');
            fileInput.value = '';
            return;
        }

        app.innerHTML = '<div class="loader"></div>';

        try {
            const source = await file.text();

            const data = await request('/api/project/valid/index.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    project_name: projectName,
                    source: source
                })
            });

            if (
                data.validation === 'in-valid' ||
                data.message === 'in-valid'
            ) {
                throw new Error('سورس پروژه معتبر نیست.');
            }

            if (!data.project || !data.project.code) {
                throw new Error('پروژه ساخته شد اما کد پروژه از سرور دریافت نشد.');
            }

            app.innerHTML = `
                <div class="page">
                    <div class="page-head">
                        <div>
                            <h1>پروژه ساخته شد</h1>
                            <p class="page-sub">پروژه با موفقیت ساخته شد.</p>
                        </div>
                    </div>
                    <div class="card wide">
                        <div class="card-body">
                            <dl class="detail-list">
                                <div class="detail-item">
                                    <dt>کد پروژه</dt>
                                    <dd><code>${escapeHTML(data.project.code)}</code></dd>
                                </div>
                            </dl>
                            <button class="btn" id="open-project">ادامه</button>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('open-project').addEventListener('click', () => {
                render_project_management(data.project.code);
            });

        } catch (error) {
            console.error(error);

            app.innerHTML = `
                <div class="page">
                    <div class="page-head">
                        <div>
                            <h1>خطا در ساخت پروژه</h1>
                            <p class="page-sub">${escapeHTML(error.message)}</p>
                        </div>
                        <div class="page-actions">
                            <button class="btn secondary" id="back-dashboard">بازگشت به داشبورد</button>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('back-dashboard').addEventListener('click', () => {
                update(2);
            });
        }
    });
};

const update = (newState) => {
    state = newState;

    if (state === 0) {
        document.title = 'Li-Deploy';
        render_main();
    } else if (state === 1) {
        document.title = 'Li-Deploy | ورود';
        render_login();
    } else if (state === 2) {
        render_dashboard();
    }
};

const mainPage = document.getElementById('main-page');
const loginPage = document.getElementById('login-page');
const dashboardPage = document.getElementById('dashboard-page');

if (mainPage) {
    mainPage.addEventListener('click', () => update(0));
}

if (loginPage) {
    loginPage.addEventListener('click', () => update(1));
}

if (dashboardPage) {
    dashboardPage.addEventListener('click', () => update(2));
}

update(0);
