from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from django.urls import re_path
from django.views.generic.base import RedirectView
from django.contrib.staticfiles.storage import staticfiles_storage

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('users.urls', namespace='users')),
    path('clients/', include('clients.urls', namespace='clients')),
    path('studios/', include('studios.urls', namespace='studios')),
    path('references/', include('references.urls', namespace='references')),
    path('calendar/', include('calendar_app.urls', namespace='calendar')),
    # path("__debug__/", include("debug_toolbar.urls")),
]

# Добавляем URL-шаблоны для обработки медиа-файлов в режиме разработки
if settings.DEBUG:
    # В режиме разработки
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    # В режиме продакшена/с DEBUG=False
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {
            'document_root': settings.MEDIA_ROOT,
        }),
    ]

urlpatterns += [
    path('favicon.ico', RedirectView.as_view(
        url=staticfiles_storage.url('images/favicon.ico')
    )),
]