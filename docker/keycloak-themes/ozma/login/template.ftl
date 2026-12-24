<#--
  Page layout of the Ozma login theme.

  Derived from theme/base/login/template.ftl of Keycloak 26.8: the <head>
  scripts and the macro contract (sections, parameters, element ids) are kept
  as they are there, only the <body> markup is ours. When upgrading Keycloak,
  compare the <head> part with the new base template.
-->
<#import "footer.ftl" as loginFooter>
<#import "theme-resources.ftl" as themeResourceTags>
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<#-- Brand: theme property (KEYCLOAK_BRAND_NAME) first, then the realm's own name. -->
<#assign ozBrandLabel = (properties.ozBrandLabel!'')?trim>
<#if !ozBrandLabel?has_content>
    <#assign ozBrandLabel = (realm.displayName!realm.name)?trim>
</#if>
<#-- Later steps of a multi-step login show the username in place of the page title. -->
<#assign ozShowUsername = auth?has_content && auth.showUsername() && !auth.showResetCredentials()>
<#assign ozBrandUrl = (properties.ozBrandUrl!'')?trim>
<#if !ozBrandUrl?has_content>
    <#assign ozBrandUrl = (client.baseUrl)!''>
</#if>
<!DOCTYPE html>
<html class="${properties.kcHtmlClass!}" lang="${lang}"<#if realm.internationalizationEnabled> dir="${(locale.rtl)?then('rtl','ltr')}"</#if>>

<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="robots" content="noindex, nofollow">
    <meta name="color-scheme" content="light dark">

    <#if properties.meta?has_content>
        <#list properties.meta?split(' ') as meta>
            <meta name="${meta?split('==')[0]}" content="${meta?split('==')[1]}"/>
        </#list>
    </#if>
    <title>${msg("loginTitle", ozBrandLabel)}</title>
    <link rel="icon" type="image/png" href="${url.resourcesPath}/img/favicon.png" />
    <#if themeResources?? && themeResources.stylesCommon?has_content>
        <@themeResourceTags.renderStyles themeResources.stylesCommon url.resourcesCommonPath />
    <#elseif properties.stylesCommon?has_content>
        <#list properties.stylesCommon?split(' ') as style>
            <link href="${url.resourcesCommonPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if themeResources?? && themeResources.styles?has_content>
        <@themeResourceTags.renderStyles themeResources.styles url.resourcesPath />
    <#elseif properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if themeResources?? && themeResources.scripts?has_content>
        <@themeResourceTags.renderScripts themeResources.scripts url.resourcesPath "text/javascript" />
    <#elseif properties.scripts?has_content>
        <#list properties.scripts?split(' ') as script>
            <script src="${url.resourcesPath}/${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="importmap">
        {
            "imports": {
                "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js"
            }
        }
    </script>
    <script src="${url.resourcesPath}/js/menu-button-links.js" type="module"></script>
    <#if scripts??>
        <#list scripts as script>
            <script src="${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="module">
        <#outputformat "JavaScript">
        import { startSessionPolling } from ${(url.resourcesPath + "/js/authChecker.js")?c};

        startSessionPolling(
            ${url.ssoLoginInOtherTabsUrl?c}
        );
        </#outputformat>
    </script>
    <script type="module">
        document.addEventListener("click", (event) => {
            const link = event.target.closest("a[data-once-link]");

            if (!link) {
                return;
            }

            if (link.getAttribute("aria-disabled") === "true") {
                event.preventDefault();
                return;
            }

            const { disabledClass } = link.dataset;

            if (disabledClass) {
                link.classList.add(...disabledClass.trim().split(/\s+/));
            }

            link.setAttribute("role", "link");
            link.setAttribute("aria-disabled", "true");
        });
    </script>
    <#if authenticationSession??>
        <script type="module">
            <#outputformat "JavaScript">
            import { checkAuthSession } from ${(url.resourcesPath + "/js/authChecker.js")?c};

            checkAuthSession(
                ${authenticationSession.authSessionIdHash?c}
            );
            </#outputformat>
        </script>
    </#if>
</head>

<body class="oz-body ${properties.kcBodyClass!}" data-page-id="login-${pageId}">
<div class="oz-backdrop" aria-hidden="true"></div>

<header class="oz-topbar" id="kc-header">
    <#if ozBrandUrl?has_content>
        <a class="oz-brand" id="kc-header-wrapper" href="${ozBrandUrl}">
            <img class="oz-brand__logo" src="${url.resourcesPath}/img/logo.png" alt="" width="36" height="36" />
            <span class="oz-brand__name">${ozBrandLabel}</span>
        </a>
    <#else>
        <span class="oz-brand" id="kc-header-wrapper">
            <img class="oz-brand__logo" src="${url.resourcesPath}/img/logo.png" alt="" width="36" height="36" />
            <span class="oz-brand__name">${ozBrandLabel}</span>
        </span>
    </#if>
</header>

<main class="oz-main">
    <section class="oz-card" aria-labelledby="${ozShowUsername?then('kc-attempted-username', 'kc-page-title')}">
        <header class="oz-card__header">
            <div class="oz-card__heading">
                <#if !ozShowUsername>
                    <h1 id="kc-page-title"><#nested "header"></h1>
                <#else>
                    <#nested "show-username">
                    <div id="kc-username" class="oz-attempted">
                        <label id="kc-attempted-username">${auth.attemptedUsername}</label>
                        <a id="reset-login" class="oz-attempted__restart" href="${url.loginRestartFlowUrl}"
                           aria-label="${msg("restartLoginTooltip")}" title="${msg("restartLoginTooltip")}">
                            <i class="oz-icon oz-icon--restart" aria-hidden="true"></i>
                        </a>
                    </div>
                </#if>
                <#if displayRequiredFields>
                    <p class="oz-required-note"><span class="required">*</span> ${msg("requiredFields")}</p>
                </#if>
            </div>

            <#if realm.internationalizationEnabled && locale.supported?size gt 1>
                <div class="oz-locale" id="kc-locale">
                    <div id="kc-locale-wrapper">
                        <div id="kc-locale-dropdown" class="menu-button-links oz-locale__dropdown">
                            <button tabindex="1" id="kc-current-locale-link" class="oz-locale__toggle" type="button"
                                    aria-label="${msg("languages")}" aria-haspopup="true" aria-expanded="false"
                                    aria-controls="language-switch1">
                                <i class="oz-icon oz-icon--globe" aria-hidden="true"></i>
                                <span class="oz-sr-only">${locale.current}</span>
                            </button>
                            <ul role="menu" tabindex="-1" aria-labelledby="kc-current-locale-link"
                                aria-activedescendant="" id="language-switch1" class="oz-locale__menu">
                                <#assign i = 1>
                                <#list locale.supported as l>
                                    <li role="none">
                                        <a role="menuitem" id="language-${i}" class="oz-locale__item"
                                           href="${l.url}"<#if l.languageTag == locale.currentLanguageTag> aria-current="true"</#if>>${l.label}</a>
                                    </li>
                                    <#assign i++>
                                </#list>
                            </ul>
                        </div>
                    </div>
                </div>
            </#if>
        </header>

        <div id="kc-content">
            <div id="kc-content-wrapper" class="oz-card__body">

                <#-- App-initiated actions should not see warning messages about the need to complete the action -->
                <#-- during login.                                                                               -->
                <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
                    <div class="oz-alert oz-alert--${message.type} alert-${message.type}" role="alert">
                        <i class="oz-icon oz-icon--${message.type}" aria-hidden="true"></i>
                        <span class="kc-feedback-text">${kcSanitize(message.summary)?no_esc}</span>
                    </div>
                </#if>

                <#nested "form">

                <#if auth?has_content && auth.showTryAnotherWayLink()>
                    <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post">
                        <div class="oz-secondary-action">
                            <input type="hidden" name="tryAnotherWay" value="on"/>
                            <a href="#" id="try-another-way"
                               onclick="document.forms['kc-select-try-another-way-form'].requestSubmit();return false;">${msg("doTryAnotherWay")}</a>
                        </div>
                    </form>
                </#if>

                <#if switchOrganizationEnabled?? && switchOrganizationEnabled>
                    <form id="kc-switch-organization-form" action="${url.loginAction}" method="post">
                        <div class="oz-secondary-action">
                            <input type="hidden" name="switchOrganization" value="true"/>
                            <a href="#" id="switch-organization"
                               onclick="document.forms['kc-switch-organization-form'].requestSubmit();return false;">${msg("doSwitchOrganization")}</a>
                        </div>
                    </form>
                </#if>

                <#nested "socialProviders">

                <#if displayInfo>
                    <div id="kc-info" class="${properties.kcSignUpClass!}">
                        <div id="kc-info-wrapper">
                            <#nested "info">
                        </div>
                    </div>
                </#if>
            </div>
        </div>

        <@loginFooter.content/>
    </section>
</main>
</body>
</html>
</#macro>
