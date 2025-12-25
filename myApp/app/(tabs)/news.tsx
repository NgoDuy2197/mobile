import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { storage } from '@/utils/storage';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts } from '@/constants/theme';

const AUTH_TOKEN_KEY = 'news_screen_auth_token';

type SnackbarState = { visible: boolean; message: string; type: 'error' | 'success' };
type Article = {
  title: string;
  description: string;
  link: string;
  pubDate: string;
};

const parseRssFeed = (xml: string): Article[] => {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];

  const extractTag = (block: string, tag: string) => {
    const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i');
    const match = block.match(regex);
    return match ? match[1].trim() : '';
  };

  const cleanValue = (value: string) => value.replace(/<!\[CDATA\[|\]\]>/g, '').trim();

  return items.map((match) => {
    const block = match[1];
    const title = cleanValue(extractTag(block, 'title'));
    const description = cleanValue(extractTag(block, 'description'));
    const link = cleanValue(extractTag(block, 'link'));
    const pubDate = cleanValue(extractTag(block, 'pubDate'));

    if (!title && !description) {
      return null;
    }

    return {
      title,
      description,
      link,
      pubDate,
    };
  }).filter((item): item is Article => Boolean(item?.link));
};

export default function NewsScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [isCheckingToken, setCheckingToken] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [rssLoading, setRssLoading] = useState(false);
  const [articles, setArticles] = useState<Article[]>([]);
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    visible: false,
    message: '',
    type: 'error',
  });
  const snackbarTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSnackbar = (message: string, type: 'error' | 'success' = 'error') => {
    if (snackbarTimer.current) {
      clearTimeout(snackbarTimer.current);
    }
    setSnackbar({ visible: true, message, type });
    snackbarTimer.current = setTimeout(() => {
      setSnackbar((prev) => ({ ...prev, visible: false }));
    }, 3000);
  };

  useEffect(() => {
    storage
      .getItem(AUTH_TOKEN_KEY)
      .then((storedToken) => {
        if (storedToken) {
          setToken(storedToken);
        }
      })
      .finally(() => setCheckingToken(false));

    return () => {
      if (snackbarTimer.current) {
        clearTimeout(snackbarTimer.current);
      }
    };
  }, []);

  const handleLogin = async () => {
    if (username.trim() !== 'admin' || password.trim() !== 'admin') {
      showSnackbar('Sai tài khoản hoặc mật khẩu (admin/admin).', 'error');
      return;
    }

    setLoginLoading(true);
    try {
      const generatedToken = `token-${Date.now()}`;
      await storage.setItem(AUTH_TOKEN_KEY, generatedToken);
      setToken(generatedToken);
      showSnackbar('Đăng nhập thành công!', 'success');
    } catch (error) {
      showSnackbar('Không thể lưu token. Thử lại sau.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await storage.deleteItem(AUTH_TOKEN_KEY);
    setToken(null);
    setArticles([]);
    showSnackbar('Đã đăng xuất.', 'success');
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      // Placeholder: in real app, swap for Google auth flow
      const generatedToken = `google-token-${Date.now()}`;
      await storage.setItem(AUTH_TOKEN_KEY, generatedToken);
      setToken(generatedToken);
      showSnackbar('Đăng nhập Google thành công!', 'success');
    } catch (error) {
      showSnackbar('Không thể hoàn tất Google login.', 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  const authFetch = async (url: string) => {
    const storedToken = token ?? (await storage.getItem(AUTH_TOKEN_KEY));
    return fetch(url, {
      headers: {
        Authorization: `Bearer ${storedToken ?? ''}`,
      },
    });
  };

  const fetchRss = async () => {
      showSnackbar("xml1")
    if (!token) {
      showSnackbar('Bạn cần đăng nhập trước.', 'error');
      return;
    }

    setRssLoading(true);
    let link = "https://vnexpress.net/rss/tin-moi-nhat.rss"
    try {
      // showSnackbar("xml1", 'success')
      // const res = await fetch(link);
      // const xml1 = await res.text();
      // showSnackbar(xml1)
      // return

      const response = await authFetch(link);

      if (!response.ok) {
        throw new Error(`Lỗi ${response.status}`);
      }

      const xml = await response.text();
      const parsed = parseRssFeed(xml);
      setArticles(parsed);
      showSnackbar(`Đã tải ${parsed.length} tin mới.`, 'success');
    } catch (error) {
      showSnackbar(`Không thể lấy RSS. Kiểm tra kết nối: ${link} - ${error}`, 'error');
    } finally {
      setRssLoading(false);
    }
  };

  const renderArticle = ({ item }: { item: Article }) => (
    <TouchableOpacity
      style={styles.articleCard}
      activeOpacity={0.85}
      onPress={() => Linking.openURL(item.link)}>
      <ThemedText type="defaultSemiBold" style={styles.articleTitle}>
        {item.title}
      </ThemedText>
      <ThemedText style={styles.articleMeta}>{item.pubDate}</ThemedText>
      <ThemedText numberOfLines={3} style={styles.articleDescription}>
        {item.description}
      </ThemedText>
    </TouchableOpacity>
  );

  if (isCheckingToken) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#2f95dc" />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {!token ? (
        <View style={styles.card}>
          <ThemedText type="title" style={styles.title}>
            Đăng nhập để xem tin
          </ThemedText>
          <ThemedText style={styles.subtitle}>
            Sử dụng tài khoản mặc định admin/admin để tiếp tục.
          </ThemedText>

          <ThemedText type="defaultSemiBold" style={styles.label}>
            Tên đăng nhập
          </ThemedText>
          <TextInput
            style={styles.input}
            placeholder="admin"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
            placeholderTextColor="#8A8A8A"
          />

          <ThemedText type="defaultSemiBold" style={styles.label}>
            Mật khẩu
          </ThemedText>
          <TextInput
            style={styles.input}
            placeholder="admin"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholderTextColor="#8A8A8A"
          />

          <TouchableOpacity
            style={[styles.button, loginLoading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loginLoading}
            activeOpacity={0.8}>
            {loginLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText type="defaultSemiBold" style={styles.buttonText}>
                Đăng nhập
              </ThemedText>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.googleButton, googleLoading && styles.buttonDisabled]}
            onPress={handleGoogleLogin}
            disabled={googleLoading}
            activeOpacity={0.85}>
            {googleLoading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <>
                <Ionicons name="logo-google" size={20} color="#000" />
                <ThemedText type="defaultSemiBold" style={styles.googleButtonText}>
                  Đăng nhập với Google
                </ThemedText>
              </>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <View>
              <ThemedText type="title" style={styles.title}>
                Tin tức VNExpress
              </ThemedText>
              <ThemedText style={styles.subtitle}>
                Bấm nút bên dưới để lấy RSS mới nhất.
              </ThemedText>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <ThemedText type="defaultSemiBold" style={styles.logoutText}>
                Đăng xuất
              </ThemedText>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, rssLoading && styles.buttonDisabled]}
            onPress={fetchRss}
            disabled={rssLoading}
            activeOpacity={0.85}>
            {rssLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <ThemedText type="defaultSemiBold" style={styles.buttonText}>
                Lấy tin VNExpress
              </ThemedText>
            )}
          </TouchableOpacity>

          <FlatList
            data={articles}
            keyExtractor={(item) => item.link}
            renderItem={renderArticle}
            contentContainerStyle={styles.articlesList}
            ListEmptyComponent={
              !rssLoading ? (
                <ThemedText style={styles.emptyText}>
                  Chưa có dữ liệu. Bấm nút để tải tin.
                </ThemedText>
              ) : null
            }
          />
        </View>
      )}

      {snackbar.visible && (
        <View pointerEvents="box-none" style={styles.snackbarWrapper}>
          <View
            style={[
              styles.snackbar,
              snackbar.type === 'error' ? styles.snackbarError : styles.snackbarSuccess,
            ]}>
            <ThemedText style={styles.snackbarText}>{snackbar.message}</ThemedText>
            <TouchableOpacity onPress={() => setSnackbar((prev) => ({ ...prev, visible: false }))}>
              <ThemedText type="defaultSemiBold" style={styles.snackbarAction}>
                Đóng
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    gap: 16,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    borderRadius: 20,
    padding: 24,
    gap: 12,
  },
  title: {
    fontFamily: Fonts.rounded,
  },
  subtitle: {
    marginBottom: 8,
  },
  label: {
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    borderColor: '#2f95dc',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: {
    marginTop: 16,
    backgroundColor: '#2f95dc',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
  },
  googleButton: {
    marginTop: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#d3d3d3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  googleButtonText: {
    color: '#000',
    fontSize: 16,
  },
  content: {
    flex: 1,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#555',
  },
  logoutText: {
    color: '#fff',
  },
  articlesList: {
    paddingBottom: 32,
    gap: 12,
  },
  articleCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    gap: 6,
  },
  articleTitle: {
    fontSize: 18,
  },
  articleMeta: {
    fontSize: 14,
    opacity: 0.7,
  },
  articleDescription: {
    fontSize: 15,
    lineHeight: 22,
  },
  emptyText: {
    textAlign: 'center',
    paddingTop: 40,
  },
  snackbarWrapper: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
  },
  snackbar: {
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  snackbarError: {
    backgroundColor: '#D64550',
  },
  snackbarSuccess: {
    backgroundColor: '#2ECC71',
  },
  snackbarText: {
    color: '#fff',
    flex: 1,
  },
  snackbarAction: {
    color: '#fff',
  },
});
