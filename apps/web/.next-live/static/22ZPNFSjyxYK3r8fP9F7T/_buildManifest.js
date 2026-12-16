self.__BUILD_MANIFEST = {
  "__rewrites": {
    "afterFiles": [
      {
        "source": "/frappe/api/:path*"
      },
      {
        "source": "/frappe/files/:path*"
      },
      {
        "source": "/frappe/private/files/:path*"
      },
      {
        "source": "/files/:path*"
      }
    ],
    "beforeFiles": [],
    "fallback": []
  },
  "sortedPages": [
    "/_app",
    "/_error"
  ]
};self.__BUILD_MANIFEST_CB && self.__BUILD_MANIFEST_CB()